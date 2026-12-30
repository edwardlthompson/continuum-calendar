package org.fossify.calendar.continuum

import android.os.Bundle
import android.widget.CheckBox
import androidx.core.view.isVisible
import org.fossify.calendar.R
import org.fossify.calendar.activities.SimpleActivity
import org.fossify.calendar.databinding.ActivityDuplicateScannerBinding
import org.fossify.calendar.extensions.eventsDB
import org.fossify.calendar.extensions.eventsHelper
import org.fossify.calendar.helpers.Formatter
import org.fossify.commons.dialogs.ConfirmationDialog
import org.fossify.commons.extensions.updateTextColors
import org.fossify.commons.extensions.viewBinding
import org.fossify.commons.helpers.NavigationIcon
import org.fossify.commons.helpers.ensureBackgroundThread

/** Scan for duplicate events and let the user explicitly pick which copies to delete. */
class DuplicateScannerActivity : SimpleActivity() {
    private val binding by viewBinding(ActivityDuplicateScannerBinding::inflate)
    private var candidates: List<DuplicateEventItem> = emptyList()
    private val selectedIds = linkedSetOf<Long>()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(binding.root)
        setupEdgeToEdge(padBottomSystem = listOf(binding.duplicateScannerNestedScrollview))
        setupMaterialScrollListener(
            binding.duplicateScannerNestedScrollview,
            binding.duplicateScannerAppbar,
        )
        binding.duplicateScannerScan.setOnClickListener { runScan() }
        binding.duplicateScannerSelectAll.setOnClickListener { setAllSelected(true) }
        binding.duplicateScannerClear.setOnClickListener { setAllSelected(false) }
        binding.duplicateScannerDelete.setOnClickListener { confirmDelete() }
    }

    override fun onResume() {
        super.onResume()
        setupTopAppBar(
            topAppBar = binding.duplicateScannerAppbar,
            navigationIcon = NavigationIcon.Arrow,
        )
        updateTextColors(binding.duplicateScannerHolder)
    }

    private fun runScan() {
        binding.duplicateScannerSummary.setText(R.string.continuum_duplicate_scanning)
        ensureBackgroundThread {
            val items = eventsDB.getAllEvents().mapNotNull { DuplicateEvents.fromEvent(it) }
            val plan = DuplicateEvents.planDuplicateCleanup(items)
            runOnUiThread {
                candidates = plan.remove
                selectedIds.clear()
                renderResults(plan.groupCount)
            }
        }
    }

    private fun renderResults(groupCount: Int) = with(binding) {
        duplicateScannerList.removeAllViews()
        if (candidates.isEmpty()) {
            duplicateScannerSummary.setText(R.string.continuum_duplicate_none)
            duplicateScannerSelectAll.isVisible = false
            duplicateScannerClear.isVisible = false
            duplicateScannerDelete.isVisible = false
            return
        }
        duplicateScannerSummary.text = getString(
            R.string.continuum_duplicate_found,
            candidates.size,
            groupCount,
        )
        duplicateScannerSelectAll.isVisible = true
        duplicateScannerClear.isVisible = true
        duplicateScannerDelete.isVisible = true
        for (item in candidates) {
            val cb = CheckBox(this@DuplicateScannerActivity).apply {
                val whenText = Formatter.getDateFromTS(item.startTS)
                val title = item.title.ifBlank { getString(R.string.continuum_duplicate_untitled) }
                text = "$title · $whenText"
                isChecked = selectedIds.contains(item.id)
                setOnCheckedChangeListener { _, checked ->
                    if (checked) selectedIds.add(item.id) else selectedIds.remove(item.id)
                    updateDeleteButton()
                }
            }
            duplicateScannerList.addView(cb)
        }
        updateTextColors(duplicateScannerHolder)
        updateDeleteButton()
    }

    private fun setAllSelected(select: Boolean) {
        selectedIds.clear()
        if (select) candidates.forEach { selectedIds.add(it.id) }
        for (i in 0 until binding.duplicateScannerList.childCount) {
            val cb = binding.duplicateScannerList.getChildAt(i) as? CheckBox ?: continue
            cb.isChecked = select
        }
        updateDeleteButton()
    }

    private fun updateDeleteButton() = with(binding) {
        val count = selectedIds.size
        duplicateScannerDelete.isEnabled = count > 0
        duplicateScannerDelete.text = getString(R.string.continuum_duplicate_delete_selected, count)
    }

    private fun confirmDelete() {
        if (selectedIds.isEmpty()) return
        val idsToDelete = selectedIds.toMutableList()
        val message = getString(R.string.continuum_duplicate_confirm_delete, idsToDelete.size)
        ConfirmationDialog(this, message) {
            ensureBackgroundThread {
                eventsHelper.deleteEvents(idsToDelete, deleteFromCalDAV = false, updateWidgets = true)
                runOnUiThread { runScan() }
            }
        }
    }
}
