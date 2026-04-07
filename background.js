async function init() {
  const { keyMap = {} } = await messenger.storage.local.get("keyMap");
  await messenger.calendarKeys.register(keyMap);
}

init();

messenger.storage.onChanged.addListener((changes) => {
  if (changes.keyMap) {
    messenger.calendarKeys.updateKeyMap(changes.keyMap.newValue || {});
  }
});
