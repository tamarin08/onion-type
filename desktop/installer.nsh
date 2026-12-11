; Use the native process detector rather than relying on PowerShell/tasklist.
; Never terminate a writer's running app automatically: ask them to close it
; so pending saves have a chance to finish before an upgrade or uninstall.
!macro customCheckAppRunning
  ${nsProcess::FindProcess} "${APP_EXECUTABLE_FILENAME}" $R0
  ${nsProcess::Unload}
  ${if} $R0 == 0
    MessageBox MB_OK|MB_ICONEXCLAMATION "Please close Onion Type before continuing, then run the installer again."
    Abort
  ${endIf}
!macroend
