const mineflayer = require('mineflayer')
const { pathfinder, Movements, goals } = require('mineflayer-pathfinder')
const collectBlock = require('mineflayer-collectblock').plugin
const pvp = require('mineflayer-pvp').plugin
const http = require('http')

// =============================================
// WEB SERVER KECIL (supaya Render detect bot)
// =============================================
const PORT = process.env.PORT || 3000
http.createServer((req, res) => {
  res.writeHead(200)
  res.end('Bot Minecraft sedang berjalan!')
}).listen(PORT, () => {
  console.log(`🌐 Web server aktif di port ${PORT}`)
})

// =============================================
// BOT MINECRAFT
// =============================================
const NAMA_TUAN = '.WateryDuck7656' 
const CONFIG = {
  host: 'AsotaTheCat-0QGH.aternos.me', 
  port: 61211, 
  username: 'Sawit_Bebas3',
  version: '1.21.11',
  auth: 'offline'
}

let bot
let mode = 'follow'

function createBot() {
  bot = mineflayer.createBot(CONFIG)
  
  bot.loadPlugin(pathfinder)
  bot.loadPlugin(collectBlock)
  bot.loadPlugin(pvp)

  bot.once('spawn', () => {
    console.log(`✅ BOT ONLINE! Lindungi: ${NAMA_TUAN}`)
    const mcData = require('minecraft-data')(bot.version)
    const movements = new Movements(bot, mcData)
    
    movements.stepHeight = 1.2
    movements.allowParkour = true
    movements.allowSprinting = true
    movements.canDig = false
    
    bot.pathfinder.setMovements(movements)
  })

  bot.on('physicsTick', () => {
    if (mode === 'idle' || !bot.entity) return

    // 1. CARI MUSUH (KECUALI ENDERMAN & TUAN)
    const musuh = bot.nearestEntity((entity) => {
      const d = entity.position.distanceTo(bot.entity.position)
      if (d > 8) return false

      const isPlayer = entity.type === 'player' && entity.username !== NAMA_TUAN && entity.username !== bot.username
      const isHostile = (entity.type === 'mob' || entity.type === 'hostile') && entity.name !== 'enderman'
      
      return isPlayer || isHostile
    })

    if (musuh) {
      bot.pvp.attack(musuh)
    } else {
      // 2. IKUT TUAN
      const tuan = bot.players[NAMA_TUAN]?.entity
      if (tuan && mode === 'follow') {
        const jarakTuan = bot.entity.position.distanceTo(tuan.position)
        if (jarakTuan > 2) {
          bot.pathfinder.setGoal(new goals.GoalFollow(tuan, 1), true)
        }
      }
    }

    // 3. PAKSA LOMPAT (ANTI-SANGKUT)
    if (bot.entity.isCollidedHorizontally && bot.entity.onGround) {
      bot.setControlState('jump', true)
    } else {
      bot.setControlState('jump', false)
    }
  })

  bot.on('chat', async (username, message) => {
    if (username !== NAMA_TUAN) return
    const msg = message.toLowerCase().trim()

    if (msg === 'ikut') { mode = 'follow'; bot.chat('On the way!') }
    if (msg === 'stop') { mode = 'idle'; bot.pathfinder.setGoal(null); bot.chat('Saya tunggu sini.') }
    
    if (msg === 'tidur') {
      const bed = bot.findBlock({ matching: (b) => bot.isABed(b), maxDistance: 4 })
      if (bed) {
        bot.activateBlock(bed)
        bot.chat('Dah set spawn!')
      }
    }
  })

  bot.on('end', () => setTimeout(createBot, 5000))
}

createBot()
