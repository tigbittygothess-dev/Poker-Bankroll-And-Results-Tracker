const path = require('path')
const fs = require('fs')
const sqlite3 = require('sqlite3').verbose()
const { app } = require('electron')

let db = null

function getDbPath() {
  return path.join(app.getPath('userData'), 'poker-tracker.db')
}

function migrate(db) {
  db.all(`PRAGMA table_info(tournaments)`, [], (err, rows) => {
    if (!err && rows) {
      const cols = rows.map(r => r.name)
      db.run(`UPDATE tournaments SET site = '' WHERE site IS NULL`)
      if (!cols.includes('site')) db.run(`ALTER TABLE tournaments ADD COLUMN site TEXT DEFAULT ''`)
      if (!cols.includes('name')) db.run(`ALTER TABLE tournaments ADD COLUMN name TEXT DEFAULT ''`)
      if (!cols.includes('rebuys')) db.run(`ALTER TABLE tournaments ADD COLUMN rebuys INTEGER DEFAULT 0`)
      if (!cols.includes('rebuy_cost')) db.run(`ALTER TABLE tournaments ADD COLUMN rebuy_cost REAL DEFAULT 0`)
      if (!cols.includes('finish_position')) db.run(`ALTER TABLE tournaments ADD COLUMN finish_position INTEGER`)
      if (!cols.includes('prize')) db.run(`ALTER TABLE tournaments ADD COLUMN prize REAL DEFAULT 0`)
      if (!cols.includes('game_type')) db.run(`ALTER TABLE tournaments ADD COLUMN game_type TEXT DEFAULT 'NLH'`)
      if (!cols.includes('venue')) db.run(`ALTER TABLE tournaments ADD COLUMN venue TEXT`)
      if (!cols.includes('notes')) db.run(`ALTER TABLE tournaments ADD COLUMN notes TEXT`)
      if (!cols.includes('status')) db.run(`ALTER TABLE tournaments ADD COLUMN status TEXT DEFAULT 'active'`)
      if (!cols.includes('structure')) db.run(`ALTER TABLE tournaments ADD COLUMN structure TEXT DEFAULT 'normal'`)
      if (!cols.includes('tournament_type')) db.run(`ALTER TABLE tournaments ADD COLUMN tournament_type TEXT DEFAULT 'Vanilla'`)
      if (!cols.includes('bounty')) db.run(`ALTER TABLE tournaments ADD COLUMN bounty REAL DEFAULT 0`)
      if (!cols.includes('players')) db.run(`ALTER TABLE tournaments ADD COLUMN players INTEGER`)
    }
  })
}

function ensureDb() {
  if (db) return
  const dbPath = path.join(app.getPath('userData'), 'poker-tracker.db')
  db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
      console.error('DB error', err)
    }
  })
  // Initialize schema if not exists
  db.serialize(() => {
    db.run(`CREATE TABLE IF NOT EXISTS tournaments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL,
      site TEXT DEFAULT '',
      buy_in REAL NOT NULL,
      rebuys INTEGER DEFAULT 0,
      rebuy_cost REAL DEFAULT 0,
      finish_position INTEGER,
      prize REAL DEFAULT 0,
      bounty REAL DEFAULT 0,
      game_type TEXT DEFAULT 'MTT',
      structure TEXT DEFAULT 'normal',
      tournament_type TEXT DEFAULT 'Vanilla',
      venue TEXT,
      notes TEXT,
      status TEXT DEFAULT 'active',
      players INTEGER,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )`)
    db.run(`CREATE TABLE IF NOT EXISTS bankroll_transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('deposit','withdrawal','tournament')),
      amount REAL NOT NULL,
      description TEXT,
      tournament_id INTEGER,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (tournament_id) REFERENCES tournaments(id)
    )`)
    db.run(`CREATE TABLE IF NOT EXISTS presets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      buy_in REAL NOT NULL,
      rebuy_cost REAL DEFAULT 0,
      game_type TEXT DEFAULT 'MTT',
      structure TEXT DEFAULT 'normal',
      tournament_type TEXT DEFAULT 'Vanilla',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )`)
    db.run(`CREATE TABLE IF NOT EXISTS license (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      key TEXT UNIQUE NOT NULL,
      activated INTEGER DEFAULT 0,
      activated_at TEXT,
      activated_machine TEXT,
      sealed INTEGER DEFAULT 0
    )`)
    db.run(`CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT
    )`)
  })
  // Run migration after schema creation
  setTimeout(() => migrate(db), 100)
}

function run(sql, params = []) {
  return new Promise((resolve, reject) => {
    ensureDb()
    db.run(sql, params, function (err) {
      if (err) return reject(err)
      resolve({ lastID: this.lastID, changes: this.changes })
    })
  })
}

function all(sql, params = []) {
  return new Promise((resolve, reject) => {
    ensureDb()
    db.all(sql, params, (err, rows) => {
      if (err) return reject(err)
      resolve(rows)
    })
  })
}

function get(sql, params = []) {
  return new Promise((resolve, reject) => {
    ensureDb()
    db.get(sql, params, (err, row) => {
      if (err) return reject(err)
      resolve(row)
    })
  })
}

function init() {
  ensureDb()
  // return API bound to this db instance
  return {
    getTournaments: () => all('SELECT * FROM tournaments ORDER BY date DESC'),
    getTournament: (id) => get('SELECT * FROM tournaments WHERE id = ?', [id]),
    addTournament: (payload) => run(`INSERT INTO tournaments (date, site, buy_in, rebuys, rebuy_cost, finish_position, prize, bounty, game_type, structure, tournament_type, venue, notes, status, players) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`, [payload.date, payload.site || '', payload.buy_in, payload.rebuys || 0, payload.rebuy_cost || 0, payload.finish_position, payload.prize || 0, payload.bounty || 0, payload.game_type || 'MTT', payload.structure || 'normal', payload.tournament_type || 'Vanilla', payload.venue, payload.notes, payload.status || 'active', payload.players || null]),
    updateTournament: async (id, payload) => {
      await run(`UPDATE tournaments SET date=?, site=?, buy_in=?, rebuys=?, rebuy_cost=?, finish_position=?, prize=?, bounty=?, game_type=?, structure=?, tournament_type=?, venue=?, notes=?, status=?, players=? WHERE id=?`, [payload.date, payload.site || '', payload.buy_in, payload.rebuys, payload.rebuy_cost, payload.finish_position, payload.prize, payload.bounty || 0, payload.game_type, payload.structure || 'normal', payload.tournament_type || 'Vanilla', payload.venue, payload.notes, payload.status, payload.players, id])
      // If tournament completed, auto-add to bankroll
      if (payload.status === 'completed' && payload.prevStatus !== 'completed') {
        const totalCost = payload.buy_in + (payload.rebuys * payload.rebuy_cost)
        const profit = (payload.prize || 0) + (payload.bounty || 0) - totalCost
        await run(`INSERT INTO bankroll_transactions (date, type, amount, description, tournament_id) VALUES (?,?,?,?,?)`, [payload.date, 'tournament', profit, `Tournament result`, id])
      }
    },
    deleteTournament: async (id) => {
      await run('DELETE FROM bankroll_transactions WHERE tournament_id = ?', [id])
      await run('DELETE FROM tournaments WHERE id = ?', [id])
    },
    getBalance: () => getBalanceInternal(),
    addDeposit: (payload) => run(`INSERT INTO bankroll_transactions (date, type, amount, description) VALUES (?,?,?,?)`, [payload.date, 'deposit', payload.amount, payload.description]),
    addWithdrawal: (payload) => run(`INSERT INTO bankroll_transactions (date, type, amount, description) VALUES (?,?,?,?)`, [payload.date, 'withdrawal', -Math.abs(payload.amount), payload.description]),
    getTransactions: () => all('SELECT * FROM bankroll_transactions ORDER BY date DESC'),
    getPresets: () => all('SELECT * FROM presets ORDER BY name'),
    addPreset: (payload) => run(`INSERT INTO presets (name, buy_in, rebuy_cost, game_type, structure, tournament_type) VALUES (?,?,?,?,?,?)`, [payload.name, payload.buy_in, payload.rebuy_cost || 0, payload.game_type || 'MTT', payload.structure || 'normal', payload.tournament_type || 'Vanilla']),
    deletePreset: (id) => run('DELETE FROM presets WHERE id = ?', [id]),
    checkLicense: async (key) => {
      const result = await get('SELECT * FROM license WHERE key = ? AND activated = 0', [key])
      if (result) {
        await run('UPDATE license SET activated = 1, activated_at = datetime("now") WHERE key = ?', [key])
        return { valid: true }
      }
      return { valid: false }
    },
    getLicenseStatus: async () => {
      const sealed = await get('SELECT value FROM settings WHERE key = ?', ['sealed'])
      if (!sealed || sealed.value !== '1') {
        return { active: false }
      }
      const result = await get('SELECT * FROM license WHERE activated = 1 ORDER BY activated_at DESC LIMIT 1', [])
      return result ? { active: true } : { active: false }
    },
    addLicense: async (key) => {
      await run(`INSERT INTO license (key) VALUES (?)`, [key])
      const sealed = await get('SELECT value FROM settings WHERE key = ?', ['sealed'])
      if (!sealed) {
        await run(`INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)`, ['sealed', '1'])
      }
    },
    getStats: async () => {
      // Placeholder stats; can be extended later
      const balanceRow = await get(`SELECT SUM(amount) as balance FROM bankroll_transactions`, [])
      const tournaments = await all('SELECT COUNT(*) as count FROM tournaments', [])
      return { balance: balanceRow?.balance || 0, tournaments: tournaments[0]?.count || 0 }
    },
    health: () => {
      return new Promise((resolve, reject) => {
        ensureDb()
        db.get('SELECT 1', [], (err, row) => {
          if (err) return reject(err)
          resolve('ok')
        })
      })
    },
    exportDb: () => {
      const dbPath = getDbPath()
      const data = fs.readFileSync(dbPath)
      return data.toString('base64')
    },
    importDb: (base64Data) => {
      const dbPath = getDbPath()
      const data = Buffer.from(base64Data, 'base64')
      fs.writeFileSync(dbPath, data)
      // Reset db connection to use new file
      db = null
      ensureDb()
      return 'ok'
    }
  }
}

function getBalanceInternal() {
  return new Promise((resolve, reject) => {
    ensureDb()
    db.get('SELECT SUM(amount) as balance FROM bankroll_transactions', [], (err, row) => {
      if (err) return reject(err)
      resolve({ balance: row?.balance || 0 })
    })
  })
}

module.exports = { init }
