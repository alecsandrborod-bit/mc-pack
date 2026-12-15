// Наборы ресурсов Cottage Witch: включаем рекомендованные сборкой (все, кроме списка ниже).
// Применяется один раз на версию; дальше игрок настраивает сам.
const PACKS_VERSION = 1
const PACKS_MARK = 'kubejs/config/packs_version.json'
const PACKS_RU = 'file/Truly Random RU Translations'

// Не рекомендованы сборкой (квест «Применение наборов ресурсов»)
const PACKS_OFF = [
  'builtin/twilight_forest_legacy_resources', // Twilight Classic
  'classic_icons', 'black_icons', 'white_icons', // иконки голосового чата
  'create:legacy_copper',
  'programer_art',
  'file/Quark Programmer Art.zip',
  'supplementaries:darker_ropes'
]
// Есть в сборке, но были выключены
const PACKS_ON = [
  'file/Chibi Spirits.zip',
  'file/Infernal Resources.zip',
  'file/MagitechPipez.zip',
  "file/Tom's Simple Storage Revamped.zip",
  'file/Vintage Camera.zip',
  'meadow:bushy_leaves',
  'vinery:bushy_leaves'
]

ClientEvents.loggedIn(event => {
  var mark = null
  try { mark = JsonIO.read(PACKS_MARK) } catch (e0) { mark = null }
  if (mark && mark.version == PACKS_VERSION) return
  try {
    var ArrayList = Java.loadClass('java.util.ArrayList')
    var repo = Client.getResourcePackRepository()
    var avail = repo.getAvailableIds()
    var sel = new ArrayList()
    var it = repo.getSelectedIds().iterator()
    var id, k
    while (it.hasNext()) {
      id = String(it.next())
      if (PACKS_OFF.indexOf(id) >= 0 || id == PACKS_RU) continue
      sel.add(id)
    }
    for (k = 0; k < PACKS_ON.length; k++) {
      if (avail.contains(PACKS_ON[k]) && !sel.contains(PACKS_ON[k])) sel.add(PACKS_ON[k])
    }
    if (avail.contains(PACKS_RU)) sel.add(PACKS_RU) // перевод всегда сверху
    repo.setSelected(sel)
    // как в меню «Наборы ресурсов» Minecraft 1.19.2 (OptionsScreen.updatePackList)
    var opts = Client.options
    opts.resourcePacks.clear()
    opts.incompatibleResourcePacks.clear()
    var pit = repo.getSelectedPacks().iterator()
    var pack
    while (pit.hasNext()) {
      pack = pit.next()
      if (pack.isFixedPosition()) continue
      opts.resourcePacks.add(pack.getId())
      if (!pack.getCompatibility().isCompatible()) opts.incompatibleResourcePacks.add(pack.getId())
    }
    opts.save()
    Client.reloadResourcePacks()
  } catch (e) {
    console.error('[packs] failed: ' + e)
    return
  }
  try { JsonIO.write(PACKS_MARK, {version: PACKS_VERSION}) } catch (e2) { console.error('[packs] mark: ' + e2) }
  console.info('[packs] applied v' + PACKS_VERSION)
})
