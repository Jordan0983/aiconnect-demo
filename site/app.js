(function () {
  var AICONNECT_SRC = "https://cdn.jsdelivr.net/npm/@tensorpass/aiconnect-elements@0.1.27/dist/aiconnect-elements.js";
  var SYSTEM =
    "You are answering as Emmanuel Kalu, in the first person, using only the tools provided. " +
    "Answer in complete sentences. Never reply with a bare yes or no. " +
    "If the tools do not confirm something, say 'Nothing in my profile shows that' and mention the closest thing that is confirmed. " +
    "Never claim skills, clients or results the tools do not return. " +
    "Training projects are not client work and must be called training projects. " +
    "Call list_gaps when asked about weaknesses or limits.";
  var SUGGESTIONS = [
    "What have you built that is open source?",
    "Have you used Salesforce?",
    "What are your gaps?",
    "Walk me through the Tollgate project."
  ];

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
    chat.setAttribute("suggestions", JSON.stringify(SUGGESTIONS));
    slot.replaceChildren(chat);
  };
  document.head.appendChild(script);
})();
