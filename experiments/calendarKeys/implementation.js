"use strict";

var { ExtensionCommon } = ChromeUtils.importESModule(
  "resource://gre/modules/ExtensionCommon.sys.mjs"
);
var { cal } = ChromeUtils.importESModule(
  "resource:///modules/calendar/calUtils.sys.mjs"
);

this.calendarKeys = class extends ExtensionCommon.ExtensionAPI {
  getAPI(context) {
    // keyMap: { "1": ["calendar-id-a", "calendar-id-b"], ... }
    let keyMap = {};

    function handleKeydown(event) {
      console.log("[CalKeys] keydown", event.key, "target:", event.target?.tagName, "contentEditable:", event.target?.isContentEditable);

      if (event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return;

      const tag = (event.target.tagName || "").toLowerCase();
      if (["input", "textarea", "search"].includes(tag)) return;
      if (event.target.isContentEditable) return;

      const key = event.key;
      if (!/^[0-9]$/.test(key)) return;

      console.log("[CalKeys] key matched, keyMap:", JSON.stringify(keyMap));

      const calendarIds = keyMap[key];
      if (!calendarIds || calendarIds.length === 0) return;

      let allCalendars;
      try {
        allCalendars = cal.manager.getCalendars();
      } catch (e) {
        return;
      }

      // Alle Kalender: zugeordnete einblenden, alle anderen ausblenden
      for (const calendar of allCalendars) {
        const shouldBeVisible = calendarIds.includes(calendar.id);
        calendar.setProperty("calendar-main-in-composite", shouldBeVisible);
      }

      event.preventDefault();
      event.stopPropagation();
    }

    for (const win of Services.wm.getEnumerator(null)) {
      win.addEventListener("keydown", handleKeydown, true);
    }

    const windowListener = {
      onOpenWindow(xulWindow) {
        const win = xulWindow.docShell.domWindow;
        win.addEventListener("load", () => {
          win.addEventListener("keydown", handleKeydown, true);
        });
      },
      onCloseWindow() {},
      onWindowTitleChange() {},
    };
    Services.wm.addListener(windowListener);

    context.callOnClose({
      close() {
        Services.wm.removeListener(windowListener);
        for (const win of Services.wm.getEnumerator(null)) {
          win.removeEventListener("keydown", handleKeydown, true);
        }
      },
    });

    return {
      calendarKeys: {
        async register(initialKeyMap) {
          keyMap = initialKeyMap || {};
        },

        async updateKeyMap(newKeyMap) {
          keyMap = newKeyMap || {};
        },

        async getCalendars() {
          return cal.manager.getCalendars().map(c => ({
            id: c.id,
            name: c.name,
            color: c.getProperty("color") || "#999999",
            visible: c.getProperty("calendar-main-in-composite") !== false,
          }));
        },
      },
    };
  }
};
