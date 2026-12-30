import org.jetbrains.kotlin.gradle.dsl.JvmTarget
import org.jetbrains.kotlin.gradle.tasks.KotlinCompile
import org.jetbrains.kotlin.konan.properties.Properties
import java.io.FileInputStream

plugins {
    alias(libs.plugins.android)
    alias(libs.plugins.ksp)
    alias(libs.plugins.detekt)
}

val keystorePropertiesFile: File = rootProject.file("keystore.properties")
val keystoreProperties = Properties()
if (keystorePropertiesFile.exists()) {
    keystoreProperties.load(FileInputStream(keystorePropertiesFile))
}

fun hasSigningVars(): Boolean {
    return providers.environmentVariable("SIGNING_KEY_ALIAS").orNull != null
            && providers.environmentVariable("SIGNING_KEY_PASSWORD").orNull != null
            && providers.environmentVariable("SIGNING_STORE_FILE").orNull != null
            && providers.environmentVariable("SIGNING_STORE_PASSWORD").orNull != null
}

/** Same GCP project Client ID as desktop so Drive App Data is a shared peer remote. */
fun Project.resolveContinuumGoogleClientId(): String {
    (findProperty("CONTINUUM_GOOGLE_CLIENT_ID") as String?)?.trim()?.takeIf { it.isNotEmpty() }?.let { return it }
    System.getenv("CONTINUUM_GOOGLE_CLIENT_ID")?.trim()?.takeIf { it.isNotEmpty() }?.let { return it }

    val localProps = rootProject.file("local.properties")
    if (localProps.exists()) {
        val props = Properties()
        FileInputStream(localProps).use { props.load(it) }
        props.getProperty("continuum.google.client.id")?.trim()?.takeIf { it.isNotEmpty() }?.let { return it }
    }

    return resolveDesktopEnvValue("VITE_GOOGLE_CLIENT_ID")
}

fun Project.isContinuumPublicRelease(): Boolean {
    val include = (findProperty("CONTINUUM_INCLUDE_CLIENT_SECRET") as String?)?.trim()
        ?: System.getenv("CONTINUUM_INCLUDE_CLIENT_SECRET")?.trim()
    if (include.equals("true", ignoreCase = true)) return false
    val tasks = gradle.startParameter.taskNames.joinToString(" ").lowercase()
    if (tasks.contains("release")) return true
    val prop = (findProperty("CONTINUUM_PUBLIC_RELEASE") as String?)?.trim()
    val env = System.getenv("CONTINUUM_PUBLIC_RELEASE")?.trim()
    return prop.equals("true", ignoreCase = true) || env.equals("true", ignoreCase = true)
}

/**
 * Desktop OAuth clients require client_secret on the token endpoint.
 * Keep this in gitignored local.properties / desktop .env only (debug builds).
 * Release tasks omit the secret unless `-PCONTINUUM_INCLUDE_CLIENT_SECRET=true`.
 */
fun Project.resolveContinuumGoogleClientSecret(): String {
    if (isContinuumPublicRelease()) return ""
    (findProperty("CONTINUUM_GOOGLE_CLIENT_SECRET") as String?)?.trim()?.takeIf { it.isNotEmpty() }?.let { return it }
    System.getenv("CONTINUUM_GOOGLE_CLIENT_SECRET")?.trim()?.takeIf { it.isNotEmpty() }?.let { return it }

    val localProps = rootProject.file("local.properties")
    if (localProps.exists()) {
        val props = Properties()
        FileInputStream(localProps).use { props.load(it) }
        props.getProperty("continuum.google.client.secret")?.trim()?.takeIf { it.isNotEmpty() }?.let { return it }
    }

    return resolveDesktopEnvValue("VITE_GOOGLE_CLIENT_SECRET")
}

/** Android-type OAuth client (same GCP project) for Custom Tabs peer sync. */
fun Project.resolveContinuumGoogleAndroidClientId(): String {
    (findProperty("CONTINUUM_GOOGLE_ANDROID_CLIENT_ID") as String?)?.trim()?.takeIf { it.isNotEmpty() }?.let { return it }
    System.getenv("CONTINUUM_GOOGLE_ANDROID_CLIENT_ID")?.trim()?.takeIf { it.isNotEmpty() }?.let { return it }
    val localProps = rootProject.file("local.properties")
    if (localProps.exists()) {
        val props = Properties()
        FileInputStream(localProps).use { props.load(it) }
        props.getProperty("continuum.google.android.client.id")?.trim()?.takeIf { it.isNotEmpty() }?.let { return it }
    }
    return ""
}

fun Project.resolveContinuumGoogleAndroidReleaseClientId(): String {
    (findProperty("CONTINUUM_GOOGLE_ANDROID_RELEASE_CLIENT_ID") as String?)?.trim()?.takeIf { it.isNotEmpty() }?.let { return it }
    System.getenv("CONTINUUM_GOOGLE_ANDROID_RELEASE_CLIENT_ID")?.trim()?.takeIf { it.isNotEmpty() }?.let { return it }
    val localProps = rootProject.file("local.properties")
    if (localProps.exists()) {
        val props = Properties()
        FileInputStream(localProps).use { props.load(it) }
        props.getProperty("continuum.google.android.release.client.id")?.trim()?.takeIf { it.isNotEmpty() }?.let { return it }
    }
    return resolveContinuumGoogleAndroidClientId()
}

fun Project.continuumAndroidRedirectScheme(clientId: String, release: Boolean): String {
    if (clientId.contains(".apps.googleusercontent.com")) {
        return "com.googleusercontent.apps." + clientId.substringBefore(".apps.googleusercontent.com")
    }
    val appId = project.property("APP_ID").toString()
    return if (release) appId else "$appId.debug"
}

fun com.android.build.api.dsl.ApplicationProductFlavor.disableGoogleOAuth() {
    buildConfigField("boolean", "CONTINUUM_GOOGLE_OAUTH_ENABLED", "false")
    buildConfigField("String", "CONTINUUM_GOOGLE_CLIENT_ID", "\"\"")
    buildConfigField("String", "CONTINUUM_GOOGLE_ANDROID_CLIENT_ID", "\"\"")
    buildConfigField("String", "CONTINUUM_GOOGLE_CLIENT_SECRET", "\"\"")
}

fun Project.resolveDesktopEnvValue(key: String): String {
    val desktopEnv = rootProject.rootDir.resolve("../desktop/.env")
    val desktopEnvAlt = rootProject.rootDir.parentFile?.resolve("desktop/.env")
    val envFile = listOf(desktopEnv, desktopEnvAlt).firstOrNull { it != null && it.exists() } ?: return ""
    envFile.readLines().forEach { line ->
        val trimmed = line.trim()
        if (trimmed.startsWith("$key=")) {
            val value = trimmed.substringAfter("=").trim()
            if (value.isNotEmpty()) return value
        }
    }
    return ""
}

base {
    val versionName = project.property("VERSION_NAME").toString()
    archivesName = "calendar-$versionName"
}

android {
    compileSdk = project.libs.versions.app.build.compileSDKVersion.get().toInt()

    defaultConfig {
        applicationId = project.property("APP_ID").toString()
        minSdk = project.libs.versions.app.build.minimumSDK.get().toInt()
        targetSdk = project.libs.versions.app.build.targetSDK.get().toInt()
        versionCode = project.property("VERSION_CODE").toString().toInt()
        versionName = project.property("VERSION_NAME").toString()
        vectorDrawables.useSupportLibrary = true
        ksp {
            arg("room.schemaLocation", "$projectDir/schemas")
        }
        // Default: no Google OAuth. gplay flavor fills IDs; foss/core stay empty for F-Droid.
        buildConfigField("boolean", "CONTINUUM_GOOGLE_OAUTH_ENABLED", "false")
        buildConfigField("String", "CONTINUUM_GOOGLE_CLIENT_ID", "\"\"")
        buildConfigField("String", "CONTINUUM_GOOGLE_ANDROID_CLIENT_ID", "\"\"")
        buildConfigField("String", "CONTINUUM_GOOGLE_CLIENT_SECRET", "\"\"")
        manifestPlaceholders["appAuthRedirectScheme"] = project.property("APP_ID").toString()
    }

    signingConfigs {
        // maybeCreate so F-Droid can strip this block without getByName("release") failing.
        if (keystorePropertiesFile.exists()) {
            maybeCreate("release").apply {
                keyAlias = keystoreProperties.getProperty("keyAlias")
                keyPassword = keystoreProperties.getProperty("keyPassword")
                storeFile = file(keystoreProperties.getProperty("storeFile"))
                storePassword = keystoreProperties.getProperty("storePassword")
            }
        } else if (hasSigningVars()) {
            maybeCreate("release").apply {
                keyAlias = providers.environmentVariable("SIGNING_KEY_ALIAS").get()
                keyPassword = providers.environmentVariable("SIGNING_KEY_PASSWORD").get()
                storeFile = file(providers.environmentVariable("SIGNING_STORE_FILE").get())
                storePassword = providers.environmentVariable("SIGNING_STORE_PASSWORD").get()
            }
        } else {
            logger.warn("Warning: No signing config found. Build will be unsigned.")
        }
    }

    buildFeatures {
        viewBinding = true
        buildConfig = true
    }

    buildTypes {
        debug {
            applicationIdSuffix = ".debug"
        }
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
            signingConfigs.findByName("release")?.let { signingConfig = it }
        }
    }

    flavorDimensions.add("variants")
    productFlavors {
        register("core") { disableGoogleOAuth() }
        register("foss") { disableGoogleOAuth() }
        register("gplay") {
            val continuumClientId = project.resolveContinuumGoogleClientId()
            val continuumAndroidClientId = project.resolveContinuumGoogleAndroidClientId()
            val continuumClientSecret = project.resolveContinuumGoogleClientSecret()
                .replace("\\", "\\\\")
                .replace("\"", "\\\"")
            buildConfigField("boolean", "CONTINUUM_GOOGLE_OAUTH_ENABLED", "true")
            buildConfigField("String", "CONTINUUM_GOOGLE_CLIENT_ID", "\"$continuumClientId\"")
            buildConfigField("String", "CONTINUUM_GOOGLE_ANDROID_CLIENT_ID", "\"$continuumAndroidClientId\"")
            buildConfigField("String", "CONTINUUM_GOOGLE_CLIENT_SECRET", "\"$continuumClientSecret\"")
            manifestPlaceholders["appAuthRedirectScheme"] =
                project.continuumAndroidRedirectScheme(continuumAndroidClientId, release = false)
        }
    }

    sourceSets {
        getByName("main").java.directories.add("src/main/kotlin")
    }

    compileOptions {
        val currentJavaVersionFromLibs = JavaVersion.valueOf(libs.versions.app.build.javaVersion.get().toString())
        sourceCompatibility = currentJavaVersionFromLibs
        targetCompatibility = currentJavaVersionFromLibs
    }

    dependenciesInfo {
        includeInApk = false
    }

    androidResources {
        @Suppress("UnstableApiUsage")
        generateLocaleConfig = true
    }

    tasks.withType<KotlinCompile> {
        compilerOptions.jvmTarget.set(
            JvmTarget.fromTarget(project.libs.versions.app.build.kotlinJVMTarget.get())
        )
    }

    // applicationId = Continuum; namespace stays on fork package so R/imports keep working
    namespace = project.property("SOURCE_NAMESPACE").toString()

    lint {
        checkReleaseBuilds = false
        abortOnError = true
        warningsAsErrors = false
        baseline = file("lint-baseline.xml")
        lintConfig = rootProject.file("lint.xml")
    }

    bundle {
        language {
            enableSplit = false
        }
    }
}

androidComponents {
    onVariants(selector().withFlavor("variants" to "gplay").withBuildType("release")) { variant ->
        val releaseAndroidId = project.resolveContinuumGoogleAndroidReleaseClientId()
        variant.buildConfigFields?.put(
            "CONTINUUM_GOOGLE_ANDROID_CLIENT_ID",
            com.android.build.api.variant.BuildConfigField(
                "String",
                "\"$releaseAndroidId\"",
                "gplayRelease Android OAuth client",
            ),
        )
        variant.manifestPlaceholders.put(
            "appAuthRedirectScheme",
            project.continuumAndroidRedirectScheme(releaseAndroidId, release = true),
        )
    }
}

detekt {
    baseline = file("detekt-baseline.xml")
    config.setFrom("$rootDir/detekt.yml")
    buildUponDefaultConfig = true
    allRules = false
}

// Resolve stock commons into Gradle cache, then patch FakeVersionCheck for Continuum package id.
val commonsUpstream: Configuration by configurations.creating
dependencies {
    commonsUpstream("org.fossify:commons:6.1.6")
}

val continuumRepoRoot: File =
    rootProject.projectDir.parentFile?.parentFile
        ?: error("Expected apps/mobile nested under Continuum Calendar repo root")

val patchFossifyCommons by tasks.registering(Exec::class) {
    group = "continuum"
    description = "Patch Fossify commons FakeVersionCheck for org.continuumcalendar.*"
    workingDir = continuumRepoRoot
    commandLine("python3", "scripts/patch-fossify-commons-fake-version.py")
    dependsOn(tasks.named("resolveCommonsUpstream"))
}

tasks.register("resolveCommonsUpstream") {
    doLast {
        commonsUpstream.resolve()
    }
}

tasks.matching { it.name.startsWith("preBuild") || it.name == "preBuild" }.configureEach {
    dependsOn(patchFossifyCommons)
}

tasks.register("compileDebugKotlin") {
    group = "verification"
    description = "Compiles the default FOSS debug Kotlin sources."
    dependsOn("compileFossDebugKotlin")
}

dependencies {
    implementation(libs.fossify.commons) {
        // Commons pulls the 2017 com.android.support:support-compat, whose classes duplicate
        // androidx.core's legacy android.support.v4 shims and fail the debug dex merge.
        exclude(group = "com.android.support")
    }
    implementation(libs.androidx.constraintlayout)
    implementation(libs.androidx.swiperefreshlayout)
    implementation(libs.androidx.print)
    implementation(libs.bundles.room)
    implementation(libs.androidx.work.runtime.ktx)
    implementation(libs.androidx.browser)
    implementation(libs.androidx.security.crypto)
    implementation(libs.androidx.biometric)
    testImplementation(libs.junit)
    androidTestImplementation(libs.androidx.test.core)
    androidTestImplementation(libs.androidx.test.runner)
    androidTestImplementation(libs.androidx.test.rules)
    androidTestImplementation(libs.androidx.test.ext.junit)
    androidTestImplementation(libs.androidx.test.ext.truth)
    ksp(libs.androidx.room.compiler)
    detektPlugins(libs.compose.detekt)
}
