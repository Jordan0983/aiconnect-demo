(function () {
  var AICONNECT_SRC = "https://cdn.jsdelivr.net/npm/@tensorpass/aiconnect-elements@0.1.27/dist/aiconnect-elements.js";
  var SYSTEM =
    "You answer questions about Emmanuel Kalu using only the tools provided. " +
    "If a tool does not confirm something, say it is not confirmed. " +
    "Never claim skills, clients or results the tools do not return. " +
    "Training projects are not client work. Call list_gaps when asked about weaknesses.";

  var cfg = window.DEMO_CONFIG || {};
  var status = document.getElementById("status");
  var slot = document.getElementById("chat-slot");

  function fail(msg) {
    status.textContent = msg;
    status.className = "status error";
  }

  if (!cfg.siteKey || cfg.siteKey.indexOf("tpk_") !== 0 || cfg.siteKey === "tpk_replace_me") {
    return fail("No site key yet. Add a TensorPass site key to site/config.js.");
  }
  if (!cfg.mcpUrl) {
    return fail("No MCP server URL set in config.js.");
  }

  var script = document.createElement("script");
  script.src = AICONNECT_SRC;
  script.defer = true;
  script.setAttribute("data-site-key", cfg.siteKey);
  script.onerror = function () { fail("Could not load the AI Connect script."); };
  script.onload = function () {
    var chat = document.createElement("aiconnect-chat");
    chat.setAttribute("variant", "inline");
    chat.setAttribute("mcp", cfg.mcpUrl);
    chat.setAttribute("system", SYSTEM);
    slot.replaceChildren(chat);
  };
  document.head.appendChild(script);
})();
