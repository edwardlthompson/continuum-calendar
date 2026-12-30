// Tray flyout: a small borderless window with today's agenda and quick-add. It opens next to the
// tray icon and hides when it loses focus, so the main window never has to open.
use std::sync::Mutex;
use std::time::{Duration, Instant};
use tauri::{AppHandle, Manager, PhysicalPosition, WebviewUrl, WebviewWindow, WebviewWindowBuilder, Window, WindowEvent};

pub const FLYOUT_LABEL: &str = "flyout";
const LOGICAL_WIDTH: f64 = 340.0;
const LOGICAL_HEIGHT: f64 = 440.0;
const GAP: f64 = 12.0;
/// Clicking the tray while the flyout is open first steals focus (hiding it), then clicks. Ignore that reopen.
const REOPEN_GUARD: Duration = Duration::from_millis(400);

static LAST_HIDE: Mutex<Option<Instant>> = Mutex::new(None);

/// Top-left corner, in physical pixels, for a flyout of `size` anchored at the tray `click`.
/// Opens above the click on the lower half of the screen and below it on the upper half,
/// then clamps so the flyout stays fully on `screen`.
pub fn flyout_origin(click: (f64, f64), screen: (f64, f64), size: (f64, f64)) -> (i32, i32) {
    let (cx, cy) = click;
    let (sw, sh) = screen;
    let (w, h) = size;
    let x = (cx - w / 2.0).clamp(0.0, (sw - w).max(0.0));
    let raw_y = if cy > sh / 2.0 { cy - h - GAP } else { cy + GAP };
    let y = raw_y.clamp(0.0, (sh - h).max(0.0));
    (x.round() as i32, y.round() as i32)
}

fn mark_hidden() {
    if let Ok(mut last) = LAST_HIDE.lock() {
        *last = Some(Instant::now());
    }
}

fn recently_hidden() -> bool {
    LAST_HIDE
        .lock()
        .ok()
        .and_then(|last| *last)
        .is_some_and(|at| at.elapsed() < REOPEN_GUARD)
}

fn ensure(app: &AppHandle) -> tauri::Result<WebviewWindow> {
    if let Some(win) = app.get_webview_window(FLYOUT_LABEL) {
        return Ok(win);
    }
    WebviewWindowBuilder::new(app, FLYOUT_LABEL, WebviewUrl::App("index.html?view=flyout".into()))
        .title("Continuum flyout")
        .inner_size(LOGICAL_WIDTH, LOGICAL_HEIGHT)
        .decorations(false)
        .always_on_top(true)
        .skip_taskbar(true)
        .resizable(false)
        .visible(false)
        .build()
}

/// Shows the flyout beside the tray `click`, or hides it when it is already open.
pub fn toggle_at(app: &AppHandle, click: PhysicalPosition<f64>) {
    let Ok(win) = ensure(app) else { return };
    if win.is_visible().unwrap_or(false) {
        mark_hidden();
        let _ = win.hide();
        return;
    }
    if recently_hidden() {
        return;
    }
    let scale = win.scale_factor().unwrap_or(1.0);
    let monitor = app
        .monitor_from_point(click.x, click.y)
        .ok()
        .flatten()
        .or_else(|| win.primary_monitor().ok().flatten());
    let (origin, screen) = match monitor {
        Some(mon) => {
            let pos = mon.position();
            let size = mon.size();
            let rel = flyout_origin(
                (click.x - f64::from(pos.x), click.y - f64::from(pos.y)),
                (f64::from(size.width), f64::from(size.height)),
                (LOGICAL_WIDTH * scale, LOGICAL_HEIGHT * scale),
            );
            ((rel.0 + pos.x, rel.1 + pos.y), ())
        }
        None => ((click.x as i32, click.y as i32), ()),
    };
    let _ = win.set_position(PhysicalPosition::new(origin.0, origin.1));
    let _ = win.show();
    let _ = win.set_focus();
}

/// Hides the flyout when it loses focus (click elsewhere, Alt+Tab).
pub fn on_window_event(window: &Window, event: &WindowEvent) {
    if window.label() != FLYOUT_LABEL {
        return;
    }
    if let WindowEvent::Focused(false) = event {
        mark_hidden();
        let _ = window.hide();
    }
}

#[tauri::command]
pub fn flyout_hide(app: AppHandle) {
    if let Some(win) = app.get_webview_window(FLYOUT_LABEL) {
        mark_hidden();
        let _ = win.hide();
    }
}

#[tauri::command]
pub fn flyout_open_main(app: AppHandle) {
    flyout_hide(app.clone());
    crate::window_behavior::show_main(&app);
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn opens_below_the_click_on_the_upper_half() {
        let (_, y) = flyout_origin((500.0, 10.0), (1920.0, 1080.0), (340.0, 440.0));
        assert_eq!(y, 22);
    }

    #[test]
    fn opens_above_the_click_on_the_lower_half() {
        let (_, y) = flyout_origin((500.0, 1040.0), (1920.0, 1080.0), (340.0, 440.0));
        assert_eq!(y, 1040 - 440 - 12);
    }

    #[test]
    fn centres_horizontally_on_the_click() {
        let (x, _) = flyout_origin((500.0, 1040.0), (1920.0, 1080.0), (340.0, 440.0));
        assert_eq!(x, 330);
    }

    #[test]
    fn stays_on_screen_at_both_edges() {
        let (left, _) = flyout_origin((0.0, 1040.0), (1920.0, 1080.0), (340.0, 440.0));
        assert_eq!(left, 0);
        let (right, _) = flyout_origin((1919.0, 1040.0), (1920.0, 1080.0), (340.0, 440.0));
        assert_eq!(right, 1920 - 340);
    }

    #[test]
    fn scales_with_dpi() {
        let (x, _) = flyout_origin((1000.0, 10.0), (3840.0, 2160.0), (510.0, 660.0));
        assert_eq!(x, 1000 - 255);
    }
}
