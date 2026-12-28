!ifndef BUILD_UNINSTALLER
  Var ownWindow
!endif

; Closes the app before its files are replaced or removed. The installer tool's own way starts PowerShell, which looks alarming.
!macro customCheckAppRunning
  InitPluginsDir
  File "/oname=$PLUGINSDIR\close.exe" "${BUILD_RESOURCES_DIR}\window.exe"
  StrCpy $R1 "0"
  ${if} ${isUpdated}
    StrCpy $R1 "5"
  ${endIf}
  ; The same app under its first name, before version 1.17.0.
  ExecWait '"$PLUGINSDIR\close.exe" close "$INSTDIR\Gaming Center.exe" $R1'
  ${do}
    ClearErrors
    ExecWait '"$PLUGINSDIR\close.exe" close "$INSTDIR\${APP_EXECUTABLE_FILENAME}" $R1' $R0
    ${if} ${errors}
      StrCpy $R0 "0" ; it couldn't be started, so files that are still in use are noticed later
    ${endIf}
    ${if} $R0 == "0"
      ${break}
    ${endIf}
    ${if} ${Cmd} `MessageBox MB_RETRYCANCEL|MB_ICONEXCLAMATION "$(appCannotBeClosed)" /SD IDCANCEL IDCANCEL`
      SetErrorLevel 2
      Quit
    ${endIf}
  ${loop}
  ClearErrors
!macroend

; Shows the app's own window (window.cs) and hides the plain one. A silent install (/S) shows neither.
!macro customInit
  StrCpy $ownWindow "0"
  ${ifNot} ${Silent}
    StrCpy $ownWindow "1"
    InitPluginsDir
    File "/oname=$PLUGINSDIR\window.exe" "${BUILD_RESOURCES_DIR}\window.exe"
    System::Call 'kernel32::GetCurrentProcessId() i.r0'
    StrCpy $1 "new"
    ${if} ${isUpdated}
      StrCpy $1 "update"
    ${endIf}
    Exec '"$PLUGINSDIR\window.exe" $0 "$PLUGINSDIR" "$INSTDIR" ${APP_64_UNPACKED_SIZE} ${VERSION} $1'
    ClearErrors
    SetSilent silent
  ${endIf}
!macroend

!macro customInstall
  ; The installer leaves a full copy of itself behind for a kind of update this app doesn't use, so that copy goes.
  !ifdef APP_INSTALLER_STORE_FILE
    Delete "$LOCALAPPDATA\${APP_INSTALLER_STORE_FILE}"
    RMDir "$LOCALAPPDATA\${APP_PACKAGE_NAME}-updater"
  !endif

  ${if} $ownWindow == "1"
    ; Tells the window that everything is in place, and opens the app.
    FileOpen $0 "$PLUGINSDIR\ready" w
    FileClose $0
    Sleep 250
    StrCpy $1 ""
    ${if} ${isUpdated}
      StrCpy $1 "--updated"
    ${endIf}
    ${StdUtils.ExecShellAsUser} $0 "$launchLink" "open" "$1"
    ; The window closes once the app is open. Its file can only be deleted after that, and then the temporary folder can go too.
    StrCpy $2 0
    ${do}
      Sleep 250
      IntOp $2 $2 + 1
      ClearErrors
      Delete "$PLUGINSDIR\window.exe"
      ${ifNot} ${errors}
        ${break}
      ${endIf}
    ${loopUntil} $2 > 80
    ClearErrors
  ${endIf}
!macroend

; Uninstalling also takes the app out of "Start with Windows". Updates run the uninstaller too, and those leave it alone.
; Progress and settings in %APPDATA%\Gaming Center are kept.
!macro customUnInstall
  ${ifNot} ${isUpdated}
    DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "${APP_ID}"
    DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Explorer\StartupApproved\Run" "${APP_ID}"
  ${endIf}
!macroend
