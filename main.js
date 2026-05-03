const { app, BrowserWindow, ipcMain, Menu } = require('electron')
const path = require('path')
const DB = require('./lib/db')

let dbApi = null

Menu.setApplicationMenu(null)

function createWindow() {
  const win = new BrowserWindow({
    width: 1200,
    height: 900,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  })
  
  let indexPath
  if (process.env.NODE_ENV === 'development') {
    win.loadURL('http://localhost:5173')
    return
  } else {
    // Try different possible paths
    const appPath = app.getAppPath()
    const possiblePaths = [
      path.join(appPath, 'client', 'dist', 'index.html'),
      path.join(appPath, '..', 'client', 'dist', 'index.html'),
      path.join(__dirname, 'client', 'dist', 'index.html'),
      path.join(process.resourcesPath, 'app', 'client', 'dist', 'index.html')
    ]
    
    for (const p of possiblePaths) {
      console.log('Checking:', p, 'exists:', require('fs').existsSync(p))
      if (require('fs').existsSync(p)) {
        indexPath = p
        break
      }
    }
    
    if (!indexPath) {
      console.error('Could not find index.html in any location')
      return
    }
  }
  win.loadFile(indexPath)
}

app.whenReady().then(() => {
  dbApi = DB.init()
  createWindow()
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

ipcMain.handle('pokerdb-call', async (event, method, args) => {
  if (!dbApi || typeof dbApi[method] !== 'function') {
    throw new Error('Unknown method: ' + method)
  }
  const fn = dbApi[method]
  try {
    // Ensure args is an array
    const res = await fn(...(Array.isArray(args) ? args : [args]))
    return res
  } catch (e) {
    throw e && e.message ? e.message : e
  }
})
