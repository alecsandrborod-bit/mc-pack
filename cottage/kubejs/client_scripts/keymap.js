// Раскладка клавиш Cottage Witch (без конфликтов). Применяется один раз на версию.
// Чтобы разослать новую раскладку всем — поменяй KEYMAP_VERSION и значения ниже.
const KEYMAP_VERSION = 4
const KEYMAP_MARK = 'kubejs/config/keymap_version.json'

const KEYMAP = {
  'gui.xaero_enlarge_map': 'key.keyboard.unknown',
  'gui.xaero_new_waypoint': 'key.keyboard.home',
  'gui.xaero_waypoints_key': 'key.keyboard.unknown',
  'iris.keybind.reload': 'key.keyboard.unknown',
  'iris.keybind.shaderPackSelection': 'key.keyboard.unknown',
  'iris.keybind.toggleShaders': 'key.keyboard.unknown',
  'key.ars_nouveau.choose_armarium_slot': 'key.keyboard.unknown',
  'key.ars_nouveau.head_curio_hotkey': 'key.keyboard.unknown',
  'key.ars_nouveau.next_slot': 'key.keyboard.comma',
  'key.ars_nouveau.switch_armarium_slot': 'key.keyboard.unknown',
  'key.buildinggadgets.material_list': 'key.keyboard.unknown',
  'key.buildinggadgets.settings_menu': 'key.keyboard.i',
  'key.curios.open.desc': 'key.keyboard.unknown',
  'key.curiotiab.hide': 'key.keyboard.unknown',
  'key.curiotiab.use': 'key.keyboard.unknown',
  'key.disable_voice_chat': 'key.keyboard.unknown',
  'key.findme.search': 'key.keyboard.left.bracket',
  'key.ftbchunks.map': 'key.keyboard.backslash',
  'key.ftbchunks.minimap.zoomIn': 'key.keyboard.unknown',
  'key.ftbchunks.minimap.zoomOut': 'key.keyboard.unknown',
  'key.hexerei.book_hovering_recipe': 'key.keyboard.unknown',
  'key.hexerei.book_hovering_uses': 'key.keyboard.unknown',
  'key.hide_icons': 'key.keyboard.unknown',
  'key.immersive_aircraft.multi_boost': 'key.keyboard.right.control',
  'key.immersive_aircraft.multi_dismount': 'key.keyboard.end',
  'key.loadToolbarActivator': 'key.keyboard.period',
  'key.mute_microphone': 'key.keyboard.unknown',
  'key.nutritionalbalance.opennutrientgui': 'key.keyboard.j',
  'key.observable.profile': 'key.keyboard.unknown',
  'key.personality.crawl': 'key.keyboard.x',
  'key.personality.sit': 'key.keyboard.o',
  'key.socialInteractions': 'key.keyboard.unknown',
  'key.toastcontrol.clear': 'key.keyboard.unknown',
  'key.voice_chat': 'key.keyboard.unknown',
  'key.voice_chat_group': 'key.keyboard.unknown',
  'keybind.luggage.call': 'key.keyboard.semicolon',
  'keybind.luggage.wait': 'key.keyboard.semicolon:ALT',
  'quark.keybind.change_hotbar': 'key.keyboard.unknown',
  'quark.keybind.variant_selector': 'key.keyboard.unknown',
  'key.toms_storage.open_terminal': 'key.keyboard.y',
  'gui.xaero_minimap_settings': 'key.keyboard.unknown'
}

ClientEvents.loggedIn(event => {
  var mark = null
  try { mark = JsonIO.read(KEYMAP_MARK) } catch (e0) { mark = null }
  if (mark && mark.version == KEYMAP_VERSION) return
  var changed = 0
  try {
    var InputConstants = Java.loadClass('com.mojang.blaze3d.platform.InputConstants')
    var KeyModifier = Java.loadClass('net.minecraftforge.client.settings.KeyModifier')
    var KeyMapping = Java.loadClass('net.minecraft.client.KeyMapping')
    var i
    var arr = Client.options.keyMappings
    // если у игрока есть мод с клавишей на X (XRay), ползти ставим на C
    for (i = 0; i < arr.length; i++) {
      if (String(arr[i].getName()) == 'xray.config.toggle') { KEYMAP['key.personality.crawl'] = 'key.keyboard.c' }
    }
    var km, want, parts, key, mod
    for (i = 0; i < arr.length; i++) {
      km = arr[i]
      want = KEYMAP[String(km.getName())]
      if (want === undefined) continue
      parts = String(want).split(':')
      key = InputConstants.getKey(parts[0])
      mod = parts.length > 1 ? KeyModifier.valueFromString(parts[1]) : KeyModifier.NONE
      km.setKeyModifierAndCode(mod, key)
      km.setKey(key)
      changed++
    }
    KeyMapping.resetMapping()
    Client.options.save()
  } catch (e) {
    console.error('[keymap] failed while applying: ' + e)
    return
  }
  try {
    JsonIO.write(KEYMAP_MARK, {version: KEYMAP_VERSION})
  } catch (e2) {
    console.error('[keymap] could not write mark: ' + e2)
  }
  console.info('[keymap] applied v' + KEYMAP_VERSION + ', changed ' + changed)
})
