const { app, Menu, dialog, shell, BrowserWindow } = require('electron');
const path = require('path');
const { IPC_EVENT_CHANNELS } = require('./ipcContract');

function setupApplicationMenu() {
  const isMac = process.platform === 'darwin';
  const sendMenuAction = (action) => () => {
    const focusedWindow = BrowserWindow.getFocusedWindow();
    if (focusedWindow) {
      focusedWindow.webContents.send(IPC_EVENT_CHANNELS.MENU_ACTION, action);
    }
  };

  const template = [
    ...(isMac
      ? [{
          label: app.name,
          submenu: [
            { role: 'about' },
            { type: 'separator' },
            { role: 'services' },
            { type: 'separator' },
            { role: 'hide' },
            { role: 'hideOthers' },
            { role: 'unhide' },
            { type: 'separator' },
            { role: 'quit' }
          ]
        }]
      : []),
    {
      label: 'File',
      submenu: [
        { label: 'New Sphere', accelerator: 'CmdOrCtrl+N', click: sendMenuAction('new-file') },
        { label: 'Open Sphere...', accelerator: 'CmdOrCtrl+O', click: sendMenuAction('open-file') },
        { type: 'separator' },
        { label: 'Save', accelerator: 'CmdOrCtrl+S', click: sendMenuAction('save-file') },
        { label: 'Save As...', accelerator: 'CmdOrCtrl+Shift+S', click: sendMenuAction('save-as') },
        { type: 'separator' },
        { label: 'New Custom Shape...', click: sendMenuAction('new-custom-shape') },
        { label: 'Edit Custom Shape...', click: sendMenuAction('edit-custom-shape') },
        { type: 'separator' },
        isMac ? { role: 'close' } : { role: 'quit' }
      ]
    },
    // We add an Edit menu purely so copy/paste keyboard shortcuts continue to work in inputs
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' },
        { role: 'redo' },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        ...(isMac
          ? [
              { role: 'pasteAndMatchStyle' },
              { role: 'delete' },
              { role: 'selectAll' },
              { type: 'separator' },
              {
                label: 'Speech',
                submenu: [
                  { role: 'startSpeaking' },
                  { role: 'stopSpeaking' }
                ]
              }
            ]
          : [
              { role: 'delete' },
              { type: 'separator' },
              { role: 'selectAll' }
            ])
      ]
    },
    ...(!app.isPackaged
      ? [
          {
            label: 'View',
            submenu: [
              { role: 'reload' },
              { role: 'forceReload' },
              { type: 'separator' },
              { role: 'toggleDevTools' }
            ]
          }
        ]
      : []),
    {
      label: 'Help',
      submenu: [
        {
          label: 'Documentation / User Manual',
          click: async () => {
            const assetsDir = app.isPackaged ? path.join(process.resourcesPath, 'assets') : path.join(app.getAppPath(), 'assets');
            const manualPath = path.join(assetsDir, 'docs', 'user_manual.html');
            const openErr = await shell.openPath(manualPath);
            if (openErr) {
              dialog.showErrorBox('Documentation Error', `Unable to open user manual: ${openErr}`);
            }
          }
        },
        { type: 'separator' },
        {
          label: 'About Astrolabe',
          click: () => {
            dialog.showMessageBox({
              title: 'About Astrolabe',
              type: 'info',
              message: 'Astrolabe System Map',
              detail: `Version: ${app.getVersion()}\nDeveloped for Spelljammer campaigns.`,
              buttons: ['OK'],
            });
          }
        }
      ]
    }
  ];

  const menu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(menu);
}

module.exports = { setupApplicationMenu };
