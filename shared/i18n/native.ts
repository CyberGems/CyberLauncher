import { translate } from './translate';
import { languageInfo, type LanguageCode } from './languages';

export function nativeTrayLabels(language: LanguageCode) {
  return {
    showHide: translate(language, 'native_tray_showHide'),
    newApp: translate(language, 'native_tray_newApp'),
    settings: translate(language, 'native_tray_settings'),
    pinTrayIcon: translate(language, 'native_tray_pinTrayIcon'),
    help: translate(language, 'native_tray_help'),
    keyboardShortcuts: translate(language, 'native_menu_keyboardShortcuts'),
    docs: translate(language, 'native_menu_docs'),
    faq: translate(language, 'native_tray_faq'),
    changelog: translate(language, 'native_tray_changelog'),
    reportIssue: translate(language, 'native_menu_reportIssue'),
    copyDiagnostics: translate(language, 'native_menu_copyDiagnostics'),
    homepage: translate(language, 'native_tray_homepage'),
    donate: translate(language, 'native_tray_donate'),
    about: translate(language, 'native_tray_about'),
    checkUpdates: translate(language, 'native_tray_checkUpdates'),
    mostRecent: translate(language, 'native_tray_mostRecent'),
    noRecents: translate(language, 'native_tray_noRecents'),
    quit: translate(language, 'native_tray_quit'),
  };
}
export function trayMenuLabels(language: LanguageCode) {
  return {
    native_menu_back: translate(language, 'native_menu_back'),
    native_menu_show: translate(language, 'native_menu_show'),
    native_menu_hide: translate(language, 'native_menu_hide'),
    native_menu_newApp: translate(language, 'native_menu_newApp'),
    native_menu_new: translate(language, 'native_menu_new'),
    native_menu_newAccess: translate(language, 'native_menu_newAccess'),
    native_menu_importStore: translate(language, 'native_menu_importStore'),
    native_menu_settings: translate(language, 'native_menu_settings'),
    native_menu_floatingCyberBotOpen: translate(language, 'native_menu_floatingCyberBotOpen'),
    native_menu_floatingCyberBotHide: translate(language, 'native_menu_floatingCyberBotHide'),
    native_menu_floatingCyberBot: translate(language, 'native_menu_floatingCyberBot'),
    native_menu_statusVisible: translate(language, 'native_menu_statusVisible'),
    native_menu_statusHidden: translate(language, 'native_menu_statusHidden'),
    native_menu_recentsTitle: translate(language, 'native_menu_recentsTitle'),
    native_menu_viewAllRecents: translate(language, 'native_menu_viewAllRecents'),
    native_menu_noRecents: translate(language, 'native_menu_noRecents'),
    native_menu_help: translate(language, 'native_menu_help'),
    native_menu_docs: translate(language, 'native_menu_docs'),
    native_menu_keyboardShortcuts: translate(language, 'native_menu_keyboardShortcuts'),
    native_menu_star: translate(language, 'native_menu_star'),
    native_menu_suite: translate(language, 'native_menu_suite'),
    native_menu_quit: translate(language, 'native_menu_quit'),
    native_menu_pin: translate(language, 'native_menu_pin'),
    native_menu_faq: translate(language, 'native_menu_faq'),
    native_menu_changelog: translate(language, 'native_menu_changelog'),
    native_menu_reportIssue: translate(language, 'native_menu_reportIssue'),
    native_menu_copyDiagnostics: translate(language, 'native_menu_copyDiagnostics'),
    native_menu_website: translate(language, 'native_menu_website'),
    native_menu_donate: translate(language, 'native_menu_donate'),
    native_menu_about: translate(language, 'native_menu_about'),
    native_menu_updates: translate(language, 'native_menu_updates'),
    native_menu_viewAllSuite: translate(language, 'native_menu_viewAllSuite'),
    app_admin_title: translate(language, 'app_admin_title'),
  };
}
export function trayPinLabels(language: LanguageCode) {
  return {
    title: translate(language, 'native_pin_title'),
    bodyPrefix: translate(language, 'native_pin_bodyPrefix'),
    bodyGlueWord: translate(language, 'native_pin_bodyGlueWord'),
    bodyPunct: translate(language, 'native_pin_bodyPunct'),
    bodySuffix: translate(language, 'native_pin_bodySuffix'),
    dontShow: translate(language, 'native_pin_dontShow'),
    gotIt: translate(language, 'native_pin_gotIt'),
    openSettings: translate(language, 'native_pin_openSettings'),
    dismiss: translate(language, 'native_pin_dismiss'),
    close: translate(language, 'native_pin_close'),
  };
}
export function suiteDescriptions(language: LanguageCode): Record<string, string> {
  return {
    cyberclock: translate(language, 'native_suite_cyberclock'),
    cyberfeeds: translate(language, 'native_suite_cyberfeeds'),
    cyberlauncher: translate(language, 'native_suite_cyberlauncher'),
    cybermanager: translate(language, 'native_suite_cybermanager'),
    cybernotes: translate(language, 'native_suite_cybernotes'),
    cyberpaste: translate(language, 'native_suite_cyberpaste'),
    cyberpdf: translate(language, 'native_suite_cyberpdf'),
    cybersnap: translate(language, 'native_suite_cybersnap'),
    cybertray: translate(language, 'native_suite_cybertray'),
    cyberviewer: translate(language, 'native_suite_cyberviewer'),
    cyberwall: translate(language, 'native_suite_cyberwall'),
  };
}

export function toastLabels(language: LanguageCode) {
  return {
    timer: translate(language, 'native_toast_timer'),
    scheduler: translate(language, 'native_toast_scheduler'),
    storage: translate(language, 'native_storage'),
    memory: translate(language, 'native_memory'),
    system: translate(language, 'native_toast_system'),
    dismiss: translate(language, 'native_dismiss_notice'),
  };
}

/** Locale envelope attached by the native host before any toast is revealed. */
export function desktopToastLocale(language: LanguageCode) {
  return {
    language, htmlLang: languageInfo(language).htmlLang,
    windowTitle: translate(language, 'native_notification_title'),
    timerLabel: translate(language, 'native_timer_minus'),
    labels: toastLabels(language),
  };
}
