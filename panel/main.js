"use strict";
(() => {
  // node_modules/.pnpm/@openchamber+sdk@2.9.1/node_modules/@openchamber/sdk/dist/api-version.js
  var OPENCHAMBER_SDK_CHANNEL = "openchamber.sdk";
  var OPENCHAMBER_SDK_API_VERSION = 1;

  // node_modules/.pnpm/@openchamber+sdk@2.9.1/node_modules/@openchamber/sdk/dist/scrollbar-style.js
  var GUEST_SCROLLING_ATTRIBUTE = "data-oc-scrolling";
  var GUEST_SCROLLBAR_CSS = `
:root {
  /* Quiet at rest like the app's own thumbs; hover gives a clear grab target. */
  --oc-scrollbar-thumb: color-mix(in srgb, var(--oc-muted, currentColor) 18%, transparent);
  --oc-scrollbar-thumb-hover: color-mix(in srgb, var(--oc-muted, currentColor) 36%, transparent);
  scrollbar-gutter: stable;
}
* {
  scrollbar-width: thin;
  scrollbar-color: transparent transparent;
}
:hover, [${GUEST_SCROLLING_ATTRIBUTE}] {
  scrollbar-color: var(--oc-scrollbar-thumb) transparent;
}
/* Chromium's standard scrollbar properties otherwise override its pseudo-elements. */
@supports selector(::-webkit-scrollbar) {
  *, :hover, [${GUEST_SCROLLING_ATTRIBUTE}] { scrollbar-width: auto; scrollbar-color: auto; }
  ::-webkit-scrollbar { width: 6px; height: 6px; background: transparent; }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-thumb {
    background: transparent;
    border-radius: 999px;
    min-width: 24px;
    min-height: 24px;
  }
  :hover::-webkit-scrollbar-thumb, [${GUEST_SCROLLING_ATTRIBUTE}]::-webkit-scrollbar-thumb { background: var(--oc-scrollbar-thumb); }
  ::-webkit-scrollbar-thumb:hover { background: var(--oc-scrollbar-thumb-hover); }
  ::-webkit-scrollbar-corner { background: transparent; }
  ::-webkit-scrollbar-button { display: none; width: 0; height: 0; }
}
@media (forced-colors: active) {
  *, :hover, [${GUEST_SCROLLING_ATTRIBUTE}] { scrollbar-color: auto; }
  ::-webkit-scrollbar-thumb, ::-webkit-scrollbar-thumb:hover { background: CanvasText; }
}
`;
  function installGuestScrollbarActivity(doc) {
    const root2 = doc.documentElement;
    if (root2.hasAttribute("data-oc-scrollbar-activity"))
      return;
    root2.setAttribute("data-oc-scrollbar-activity", "");
    const timers = /* @__PURE__ */ new WeakMap();
    doc.addEventListener("scroll", (event) => {
      const target = event.target === doc ? root2 : event.target;
      if (!(target instanceof Element))
        return;
      if (!target.hasAttribute("data-oc-scrolling"))
        target.setAttribute("data-oc-scrolling", "");
      const pending = timers.get(target);
      if (pending !== void 0)
        clearTimeout(pending);
      timers.set(target, setTimeout(() => {
        timers.delete(target);
        target.removeAttribute("data-oc-scrolling");
      }, 1e3));
    }, { capture: true, passive: true });
  }
  var GUEST_SCROLLBAR_SCRIPT = `(${installGuestScrollbarActivity.toString()})(document);`;

  // node_modules/.pnpm/@openchamber+sdk@2.9.1/node_modules/@openchamber/sdk/dist/workspace.js
  var GUEST_STORAGE_KEY_MAX = 128;
  var GUEST_STORAGE_VALUE_BYTES = 65536;

  // node_modules/.pnpm/@openchamber+sdk@2.9.1/node_modules/@openchamber/sdk/dist/shells.js
  var GUEST_SHELL_ID_MAX = 128;
  var GUEST_SHELL_OUTPUT_TAIL_MAX = 65536;

  // node_modules/.pnpm/@openchamber+sdk@2.9.1/node_modules/@openchamber/sdk/dist/microphone.js
  var GUEST_MICROPHONE_SAMPLE_RATE_MIN = 8e3;
  var GUEST_MICROPHONE_SAMPLE_RATE_MAX = 192e3;
  var GUEST_MICROPHONE_OPEN_TIMEOUT_MS = 12e4;
  var createSampleQueue = (capacity) => {
    const chunks = [];
    let offset = 0;
    let queued = 0;
    return {
      push: (samples) => {
        chunks.push(samples);
        queued += samples.length;
        while (queued - offset > capacity && chunks.length > 1) {
          const dropped = chunks.shift();
          queued -= dropped?.length ?? 0;
          offset = 0;
        }
      },
      pull: (out) => {
        let written = 0;
        while (written < out.length && chunks.length > 0) {
          const head = chunks[0];
          const count = Math.min(out.length - written, head.length - offset);
          out.set(head.subarray(offset, offset + count), written);
          written += count;
          offset += count;
          if (offset >= head.length) {
            chunks.shift();
            queued -= head.length;
            offset = 0;
          }
        }
        out.fill(0, written);
      },
      clear: () => {
        chunks.length = 0;
        offset = 0;
        queued = 0;
      },
      get size() {
        return queued - offset;
      }
    };
  };

  // node_modules/.pnpm/@openchamber+sdk@2.9.1/node_modules/@openchamber/sdk/dist/status-controls.js
  var GUEST_STATUS_CONTROLS_MAX = 4;
  var GUEST_STATUS_CONTROL_ID = /^[a-z][a-z0-9-]{0,39}$/;
  var GUEST_STATUS_CONTROL_LABEL_MAX = 60;
  var GUEST_STATUS_CONTROL_OPTIONS_MAX = 16;
  var GUEST_STATUS_CONTROL_VALUE_MAX = 80;
  var isControlObject = (value) => Object(value) === value && !Array.isArray(value);
  var hasOnlyKeys = (value, keys) => Object.keys(value).every((key) => keys.includes(key));
  var isLabel = (value) => String(value) === value && value.length >= 1 && value.length <= GUEST_STATUS_CONTROL_LABEL_MAX;
  var isValue = (value) => String(value) === value && value.length >= 1 && value.length <= GUEST_STATUS_CONTROL_VALUE_MAX;
  var isGuestStatusControls = (controls) => {
    if (!Array.isArray(controls) || controls.length > GUEST_STATUS_CONTROLS_MAX)
      return false;
    const ids = /* @__PURE__ */ new Set();
    for (const control of controls) {
      if (!isControlObject(control) || !GUEST_STATUS_CONTROL_ID.test(control.id) || !isLabel(control.label))
        return false;
      if (control.disabled !== void 0 && control.disabled !== true && control.disabled !== false)
        return false;
      if (ids.has(control.id))
        return false;
      ids.add(control.id);
      if (control.kind === "button") {
        if (!hasOnlyKeys(control, ["kind", "id", "label", "disabled"]))
          return false;
        continue;
      }
      if (control.kind !== "select" || !hasOnlyKeys(control, ["kind", "id", "label", "value", "options", "disabled"]))
        return false;
      if (!isValue(control.value) || !Array.isArray(control.options) || control.options.length < 1 || control.options.length > GUEST_STATUS_CONTROL_OPTIONS_MAX)
        return false;
      const values = /* @__PURE__ */ new Set();
      for (const option of control.options) {
        if (!isControlObject(option) || !hasOnlyKeys(option, ["value", "label"]) || !isValue(option.value) || !isLabel(option.label) || values.has(option.value))
          return false;
        values.add(option.value);
      }
      if (!values.has(control.value))
        return false;
    }
    return true;
  };

  // node_modules/.pnpm/@openchamber+sdk@2.9.1/node_modules/@openchamber/sdk/dist/manifest.js
  var GUEST_PROVIDER_LOGO_BYTES_MAX = 1024 * 1024;
  var TRACKER_URL_TOKENS = ["{id}", "{segment}", "{segments+}"];
  var TRACKER_URL_TOKEN_SET = new Set(TRACKER_URL_TOKENS);

  // node_modules/.pnpm/@openchamber+sdk@2.9.1/node_modules/@openchamber/sdk/dist/session-events.js
  var GUEST_SESSION_EVENT_TYPES = [
    "turn-finished",
    "turn-failed",
    "permission-asked",
    "question-asked",
    "turn-started",
    "session-created",
    "session-archived",
    "session-deleted"
  ];
  var SESSION_EVENTS_IDLE_MS = 10 * 6e4;
  var EVENT_TYPES = new Set(GUEST_SESSION_EVENT_TYPES);

  // node_modules/.pnpm/@openchamber+sdk@2.9.1/node_modules/@openchamber/sdk/dist/service-host.js
  var SERVICE_SCHEDULE_IDLE_MS = 10 * 6e4;
  var MENTIONS_IDLE_MS = 10 * 6e4;

  // node_modules/.pnpm/@openchamber+sdk@2.9.1/node_modules/@openchamber/sdk/dist/file-editor.js
  var GUEST_FILE_EDITOR_CONTENT_MAX = 2e7;
  var GUEST_FILE_EDITOR_VERSION_MAX = 256;
  var fileEditorPayloadSize = (value) => "bytes" in value ? value.bytes.byteLength : value.content.length;
  var sameFileEditorDocument = (left, right) => {
    if (left.path !== right.path || left.readOnly !== right.readOnly)
      return false;
    if (left.encoding === "text" || right.encoding === "text") {
      return left.encoding === "text" && right.encoding === "text" && left.content === right.content;
    }
    if (left.bytes.byteLength !== right.bytes.byteLength)
      return false;
    for (let index = 0; index < left.bytes.byteLength; index += 1) {
      if (left.bytes[index] !== right.bytes[index])
        return false;
    }
    return true;
  };

  // node_modules/.pnpm/@openchamber+sdk@2.9.1/node_modules/@openchamber/sdk/dist/popover.js
  var GUEST_POPOVER_ID = /^[A-Za-z0-9_-]{1,80}$/;
  var GUEST_POPOVER_COORDINATE_MAX = 1e5;
  var GUEST_POPOVER_WIDTH_MIN = 160;
  var GUEST_POPOVER_WIDTH_MAX = 640;
  var GUEST_POPOVER_HEIGHT_MIN = 48;
  var GUEST_POPOVER_HEIGHT_MAX = 480;
  var GUEST_POPOVER_DATA_MAX = 16e3;
  var GUEST_POPOVER_DATA_DEPTH_MAX = 32;
  var GUEST_POPOVER_SIDES = ["left", "right", "top", "bottom"];
  var hasBoundedJsonTree = (value, depth = 0, budget = { remaining: GUEST_POPOVER_DATA_MAX }) => {
    if (--budget.remaining < 0 || depth >= GUEST_POPOVER_DATA_DEPTH_MAX)
      return false;
    if (value === null)
      return true;
    const children = Array.isArray(value) ? value : Object(value) === value ? Object.values(value) : [];
    for (const item of children) {
      if (!hasBoundedJsonTree(item, depth + 1, budget))
        return false;
    }
    return true;
  };
  var isFiniteJson = (value) => {
    if (value === null || value === true || value === false)
      return true;
    if (Array.isArray(value))
      return Object.keys(value).every((key) => /^(0|[1-9]\d*)$/.test(key) && Number(key) < value.length) && value.every(isFiniteJson);
    if (Object(value) === value) {
      const prototype = Object.getPrototypeOf(value);
      return (prototype === null || prototype === Object.prototype) && Object.values(value).every(isFiniteJson);
    }
    return String(value) === value || Number.isFinite(value);
  };
  var isGuestPopoverRequest = (request) => {
    try {
      if (String(request.id) !== request.id || !GUEST_POPOVER_ID.test(request.id) || !Number.isFinite(request.anchor.x) || Math.abs(request.anchor.x) > GUEST_POPOVER_COORDINATE_MAX || !Number.isFinite(request.anchor.y) || Math.abs(request.anchor.y) > GUEST_POPOVER_COORDINATE_MAX || !Number.isFinite(request.anchor.width) || !Number.isFinite(request.anchor.height) || request.anchor.width <= 0 || request.anchor.height <= 0 || request.anchor.width > GUEST_POPOVER_COORDINATE_MAX || request.anchor.height > GUEST_POPOVER_COORDINATE_MAX || !Number.isInteger(request.width) || request.width < GUEST_POPOVER_WIDTH_MIN || request.width > GUEST_POPOVER_WIDTH_MAX || !Number.isInteger(request.height) || request.height < GUEST_POPOVER_HEIGHT_MIN || request.height > GUEST_POPOVER_HEIGHT_MAX || request.side !== void 0 && !GUEST_POPOVER_SIDES.includes(request.side) || request.focus !== void 0 && request.focus !== true && request.focus !== false || !hasBoundedJsonTree(request.data) || !isFiniteJson(request.data))
        return false;
      return JSON.stringify(request.data).length <= GUEST_POPOVER_DATA_MAX;
    } catch {
      return false;
    }
  };

  // node_modules/.pnpm/@openchamber+sdk@2.9.1/node_modules/@openchamber/sdk/dist/navigation.js
  var GUEST_COMMIT_SHA = /^[0-9a-f]{7,64}$/i;
  var isGuestCommitSha = (value) => GUEST_COMMIT_SHA.test(value);
  var GUEST_WALKTHROUGH_BASE_MAX = 255;
  var guestNavigationCalls = (request, nextId2, refuse) => ({
    openSurface: (surfaceId, options) => request({
      channel: OPENCHAMBER_SDK_CHANNEL,
      v: OPENCHAMBER_SDK_API_VERSION,
      type: "open-surface",
      id: nextId2(),
      payload: options === void 0 ? { surfaceId } : { surfaceId, options }
    }),
    openCommit: (sha) => isGuestCommitSha(sha) ? request({ channel: OPENCHAMBER_SDK_CHANNEL, v: OPENCHAMBER_SDK_API_VERSION, type: "open-commit", id: nextId2(), payload: { sha } }) : refuse("Commit id must be 7 to 64 hex characters."),
    openWalkthrough: ({ base: base2 }) => {
      const trimmed = base2.trim();
      if (!trimmed || trimmed.length > GUEST_WALKTHROUGH_BASE_MAX)
        return refuse(`Base must contain 1 to ${GUEST_WALKTHROUGH_BASE_MAX} characters.`);
      return request({ channel: OPENCHAMBER_SDK_CHANNEL, v: OPENCHAMBER_SDK_API_VERSION, type: "open-walkthrough", id: nextId2(), payload: { base: trimmed } });
    }
  });

  // node_modules/.pnpm/@openchamber+sdk@2.9.1/node_modules/@openchamber/sdk/dist/contract.js
  var GUEST_BLOCK_ANSWER_MAX = 2e3;
  var GUEST_FILE_STAT_KINDS = ["file", "directory", "other", "missing"];
  var isStartSessionResult = (value) => Boolean(value && "sessionId" in value);
  var isPromptResult = (value) => Boolean(value && "sent" in value && !("sessionId" in value));
  var GUEST_TOAST_MAX = 500;
  var GUEST_CLIPBOARD_TEXT_MAX = 32e3;
  var GUEST_COMPOSE_TEXT_MAX = 16e3;
  var GUEST_ATTACH_ID_MAX = 128;
  var GUEST_ATTACH_TITLE_MAX = 200;
  var GUEST_ATTACH_URL_MAX = 2e3;
  var GUEST_ATTACH_TEXT_MAX = 16e3;
  var GUEST_ATTACH_AUTHOR_MAX = 80;
  var GUEST_ATTACH_BRANCH_MAX = 200;
  var GUEST_ATTACH_DATA_MAX = 16e3;
  var GUEST_REQUEST_PATH_MAX = 2e3;
  var GUEST_REQUEST_TIMEOUT_MS = 2e4;
  var GUEST_FILE_PATH_MAX = 1024;
  var GUEST_FILE_CONTENT_MAX = 2e6;
  var GUEST_GENERATE_PROMPT_MAX = 64e3;
  var GUEST_GENERATE_SYSTEM_MAX = 8e3;
  var GUEST_GENERATE_OUTPUT_TOKENS_MAX = 4e3;
  var GUEST_GENERATE_TIMEOUT_MS = 96e4;
  var GUEST_GENERATE_LATE_KEEP_MS = 60 * 6e4;
  var GUEST_BADGE_MAX = 999;
  var GUEST_FRAME_HEIGHT_MAX = 1e4;
  var GUEST_RESOLVE_ERROR_MAX = 500;
  var HOST_REQUEST_ERROR_CODES = [
    "HOST_UNAVAILABLE",
    "HOST_TIMEOUT",
    "HOST_REJECTED",
    "DISCONNECTED",
    "DISABLED",
    "BAD_PATH",
    "NO_INTEGRATION",
    "NO_SERVICE",
    "SERVICE_FAILED",
    "REQUEST_FAILED",
    "RESPONSE_TOO_LARGE",
    "NO_SESSION",
    "SESSION_BUSY",
    "NOT_GRANTED",
    "NO_DIRECTORY",
    "NOT_FOUND",
    "FILE_TOO_LARGE",
    "DENIED",
    "NO_MODEL",
    "MODEL_FAILED",
    "UNSUPPORTED"
  ];
  var SERVICE_STATUS_VALUES = ["stopped", "starting", "ready", "failed"];
  var hostRequestErrorCodeSet = new Set(HOST_REQUEST_ERROR_CODES);
  var isHostRequestErrorCode = (value) => hostRequestErrorCodeSet.has(value);
  var resolveHostRequestErrorCode = (value) => value && isHostRequestErrorCode(value) ? value : "HOST_REJECTED";
  var isJsonValue = (value) => {
    if (value === void 0)
      return false;
    if (value === null || value === true || value === false)
      return true;
    if (String(value) === value)
      return true;
    if (Number(value) === value)
      return Number.isFinite(value);
    if (Array.isArray(value))
      return value.every(isJsonValue);
    if (Object(value) === value)
      return Object.values(value).every(isJsonValue);
    return false;
  };
  var isAttachData = (value) => isJsonValue(value) && JSON.stringify(value).length <= GUEST_ATTACH_DATA_MAX;
  var clampBranch = (value) => value?.trim().slice(0, GUEST_ATTACH_BRANCH_MAX) ?? "";
  var clampAttachRequest = (request) => {
    const id = request.id.trim().slice(0, GUEST_ATTACH_ID_MAX);
    const title = request.title.trim().slice(0, GUEST_ATTACH_TITLE_MAX);
    const url = request.url.trim().slice(0, GUEST_ATTACH_URL_MAX);
    const text2 = request.text?.trim().slice(0, GUEST_ATTACH_TEXT_MAX);
    const author = request.author?.trim().slice(0, GUEST_ATTACH_AUTHOR_MAX);
    const kind = request.kind === "pull" ? "pull" : "issue";
    const next = {
      providerId: request.providerId.trim(),
      id,
      title: title || id,
      url,
      kind
    };
    if (text2) {
      next.text = text2;
    }
    if (author) {
      next.author = author;
    }
    if (kind === "pull") {
      const head = clampBranch(request.branches?.head);
      const base2 = clampBranch(request.branches?.base);
      if (head && base2) {
        next.branches = { head, base: base2 };
      }
    }
    if (isAttachData(request.data)) {
      next.data = request.data;
    }
    return next;
  };
  var clampStartSessionRequest = (request) => {
    const next = clampAttachRequest(request);
    if (request.projectId)
      next.projectId = request.projectId;
    if (request.navigation)
      next.navigation = request.navigation;
    if (request.worktree) {
      next.worktree = request.worktree;
    }
    return next;
  };
  var clampPromptRequest = (request) => {
    const next = {
      text: request.text.trim().slice(0, GUEST_COMPOSE_TEXT_MAX)
    };
    if (request.send) {
      next.send = true;
    }
    return next;
  };
  var clampBadgeCount = (count) => {
    if (count === null || !Number.isFinite(count))
      return null;
    return Math.min(GUEST_BADGE_MAX, Math.max(0, Math.round(count)));
  };
  var clampFrameHeight = (height) => {
    if (!Number.isFinite(height))
      return 0;
    return Math.min(GUEST_FRAME_HEIGHT_MAX, Math.max(0, Math.ceil(height)));
  };
  var isGuestFilePath = (value) => value.length > 0 && value.length <= GUEST_FILE_PATH_MAX && !value.includes("\0") && !value.includes("\\");
  var isGuestRequestPath = (value) => {
    if (!value.startsWith("/") || value.includes("\0") || value.includes("\\") || value.includes("://")) {
      return false;
    }
    if (value.length > GUEST_REQUEST_PATH_MAX) {
      return false;
    }
    const segments = value.split("/");
    return !segments.some((segment) => segment === "." || segment === "..");
  };
  var serviceStatusSet = new Set(SERVICE_STATUS_VALUES);
  var isServiceStatusResult = (value) => Boolean(value && "status" in value && serviceStatusSet.has(String(value.status)) && !("body" in value));
  var isFileReadResult = (value) => Boolean(value && "content" in value && String(value.content) === value.content);
  var isFileWriteResult = (value) => Boolean(value && "written" in value && value.written === true);
  var isFileListResult = (value) => Boolean(value && "entries" in value && Array.isArray(value.entries));
  var fileStatKindSet = new Set(GUEST_FILE_STAT_KINDS);
  var isFileStatResult = (value) => Boolean(value && "kind" in value && "size" in value && fileStatKindSet.has(String(value.kind)) && Number.isFinite(value.size));
  var isGenerateResult = (value) => Boolean(value && "text" in value && String(value.text) === value.text && !("status" in value));
  var HOST_PUSH_TYPES = /* @__PURE__ */ new Set([
    "workspace",
    "shells",
    "ready",
    "directory",
    "session",
    "connection",
    "settings",
    "session-lifecycle",
    "item",
    "resolve",
    "action",
    "service-event",
    "status-control-event",
    "popover-closed",
    "file-open",
    "file-snapshot",
    "file-saved",
    "generate-late",
    "microphone-audio",
    "microphone-ended"
  ]);
  var asWireRecord = (data) => Object(data) === data ? data : null;
  var isNonEmptyString = (value) => String(value) === value && value.length > 0;
  var readResultMessage = (wire) => {
    if (!isNonEmptyString(wire.id))
      return null;
    if (wire.ok === true) {
      const message = {
        channel: OPENCHAMBER_SDK_CHANNEL,
        v: OPENCHAMBER_SDK_API_VERSION,
        type: "result",
        id: wire.id,
        ok: true
      };
      if (Object(wire.payload) === wire.payload) {
        message.payload = wire.payload;
      }
      return message;
    }
    if (wire.ok === false && isNonEmptyString(wire.error)) {
      return {
        channel: OPENCHAMBER_SDK_CHANNEL,
        v: OPENCHAMBER_SDK_API_VERSION,
        type: "result",
        id: wire.id,
        ok: false,
        error: wire.error,
        code: resolveHostRequestErrorCode(isNonEmptyString(wire.code) ? wire.code : void 0)
      };
    }
    return null;
  };
  var readHostMessage = (data) => {
    const wire = asWireRecord(data);
    if (!wire || wire.channel !== OPENCHAMBER_SDK_CHANNEL || wire.v !== OPENCHAMBER_SDK_API_VERSION)
      return null;
    if (wire.type === "result")
      return readResultMessage(wire);
    if (!HOST_PUSH_TYPES.has(String(wire.type)) || Object(wire.payload) !== wire.payload)
      return null;
    return wire;
  };

  // node_modules/.pnpm/@openchamber+sdk@2.9.1/node_modules/@openchamber/sdk/dist/session-links.js
  var guestSessionLinkCalls = (request, nextId2, refuse, hostSupportsTargets) => {
    const envelope = { channel: OPENCHAMBER_SDK_CHANNEL, v: OPENCHAMBER_SDK_API_VERSION };
    const badTarget = (sessionId) => sessionId !== void 0 && (!sessionId.trim() || sessionId.length > 1024);
    const unsupported = () => refuse("UNSUPPORTED", "This OpenChamber cannot target a session or remove a link.");
    return {
      sessionLink: (payload) => {
        if (badTarget(payload.sessionId))
          return refuse("HOST_REJECTED", "Identity must contain 1 to 1024 characters.");
        if (payload.sessionId !== void 0 && !hostSupportsTargets())
          return unsupported();
        return request({ ...envelope, type: "session-link", id: nextId2(), payload: { ...clampAttachRequest(payload), sessionId: payload.sessionId } });
      },
      sessionUnlink: ({ url, sessionId }) => {
        if (badTarget(sessionId))
          return refuse("HOST_REJECTED", "Identity must contain 1 to 1024 characters.");
        if (!hostSupportsTargets())
          return unsupported();
        const address = url.trim().slice(0, GUEST_ATTACH_URL_MAX);
        if (!address)
          return refuse("BAD_PATH", "A link URL is required.");
        return request({ ...envelope, type: "session-unlink", id: nextId2(), payload: { url: address, sessionId } });
      }
    };
  };

  // node_modules/.pnpm/@openchamber+sdk@2.9.1/node_modules/@openchamber/sdk/dist/service-bytes.js
  var GUEST_SERVICE_BYTES_MAX = 67108864;
  var GUEST_SERVICE_BYTES_TIMEOUT_MS = 3e5;
  var isGuestRequestResult = (value) => Boolean(value && "status" in value && "body" in value && Number.isInteger(value.status));
  var isGuestServiceBytesResult = (value) => Boolean(value && "status" in value && "bytes" in value && Number.isInteger(value.status) && value.bytes instanceof Uint8Array);
  var guestServiceRequestCall = (send, nextId2, refuse, rejectBadPath2, hostMovesBytes) => {
    async function serviceRequest(payload) {
      if (!isGuestRequestPath(payload.path))
        return rejectBadPath2();
      const wantsBytes = payload.responseType === "bytes";
      const binary = payload.bytes !== void 0 || wantsBytes;
      if (binary && !hostMovesBytes()) {
        return refuse("UNSUPPORTED", "This OpenChamber cannot move bytes between a panel and its service.");
      }
      if (payload.bytes !== void 0) {
        if (!(payload.bytes instanceof Uint8Array) || payload.body !== void 0 || payload.method === "GET") {
          return refuse("HOST_REJECTED", "Send bytes as a Uint8Array, without a body, on a method other than GET.");
        }
        if (payload.bytes.byteLength > GUEST_SERVICE_BYTES_MAX) {
          return refuse("FILE_TOO_LARGE", `Bytes are over ${GUEST_SERVICE_BYTES_MAX}.`);
        }
      }
      const message = {
        channel: OPENCHAMBER_SDK_CHANNEL,
        v: OPENCHAMBER_SDK_API_VERSION,
        type: "service-request",
        id: nextId2(),
        payload
      };
      const result = await (binary ? send(message, GUEST_SERVICE_BYTES_TIMEOUT_MS) : send(message));
      if (wantsBytes) {
        if (isGuestServiceBytesResult(result))
          return result;
      } else if (isGuestRequestResult(result)) {
        return result;
      }
      return refuse("HOST_REJECTED", "Host service request result was empty.");
    }
    return serviceRequest;
  };

  // node_modules/.pnpm/@openchamber+sdk@2.9.1/node_modules/@openchamber/sdk/dist/project-icon.js
  var isGuestProjectIcon = (value) => {
    if (!value || Object(value) !== value)
      return false;
    const icon2 = value;
    if (icon2.kind === "image") {
      const mime = String(icon2.mime);
      const dataUrl = String(icon2.dataUrl);
      const background = icon2.background === null ? null : String(icon2.background);
      return mime === icon2.mime && mime.length > 0 && dataUrl === icon2.dataUrl && dataUrl.startsWith("data:") && (background === null || background === icon2.background);
    }
    if (icon2.kind === "symbol") {
      const symbol = String(icon2.symbol);
      const color = icon2.color === null ? null : String(icon2.color);
      return symbol === icon2.symbol && symbol.length > 0 && (color === null || color === icon2.color);
    }
    return false;
  };

  // node_modules/.pnpm/@openchamber+sdk@2.9.1/node_modules/@openchamber/sdk/dist/workspace-client.js
  var guestWorkspaceCalls = (send, nextId2, requireIdentity, refuse) => {
    const envelope = { channel: OPENCHAMBER_SDK_CHANNEL, v: OPENCHAMBER_SDK_API_VERSION };
    const readWorkspace = async (query2) => {
      if (query2.kind !== "projects")
        requireIdentity(query2.projectId);
      const result = await send({ ...envelope, type: "workspace-read", id: nextId2(), payload: query2 });
      if (!result || !("kind" in result) || !("state" in result) || result.kind !== query2.kind)
        return refuse("Host did not return workspace data.");
      return result;
    };
    return {
      listProjects: async () => {
        const result = await readWorkspace({ kind: "projects" });
        if (result.kind !== "projects")
          return refuse("Expected projects.");
        return result;
      },
      getProjectIcon: async (projectId) => {
        requireIdentity(projectId);
        const result = await send({ ...envelope, type: "project-icon", id: nextId2(), payload: { projectId } });
        if (!isGuestProjectIcon(result))
          return refuse("Host did not return a project icon.");
        return result;
      },
      listWorktrees: async (projectId) => {
        const result = await readWorkspace({ kind: "worktrees", projectId });
        if (result.kind !== "worktrees")
          return refuse("Expected worktrees.");
        return result;
      },
      listSessions: async (projectId) => {
        const result = await readWorkspace({ kind: "sessions", projectId });
        if (result.kind !== "sessions")
          return refuse("Expected sessions.");
        return result;
      }
    };
  };

  // node_modules/.pnpm/@openchamber+sdk@2.9.1/node_modules/@openchamber/sdk/dist/host.js
  var isKeyEvent = (event) => "key" in event && "metaKey" in event && "ctrlKey" in event;
  var isSaveShortcut = (event) => (event.metaKey || event.ctrlKey) && !event.altKey && !event.shiftKey && event.key.toLowerCase() === "s";
  var HostRequestError = class extends Error {
    code;
    constructor(code, message) {
      super(message);
      this.name = "HostRequestError";
      this.code = code;
    }
  };
  var rejectBadPath = () => Promise.reject(new HostRequestError("BAD_PATH", 'Request path must start with "/" and stay on the declared origin.'));
  var rejectBadFilePath = () => Promise.reject(new HostRequestError("BAD_PATH", `File path must be 1 to ${GUEST_FILE_PATH_MAX} characters without NUL or backslash.`));
  var deviceStorageScope = (options) => {
    if (options === void 0)
      return void 0;
    if (Object(options) !== options || Array.isArray(options) || options.scope !== void 0 && options.scope !== "instance" && options.scope !== "device") {
      throw new HostRequestError("HOST_REJECTED", 'Storage scope must be "instance" or "device".');
    }
    return options.scope === "device" ? "device" : void 0;
  };
  var nextId = (n) => {
    n.value += 1;
    return `oc-${n.value}`;
  };
  var connectHost = (options = {}) => {
    const target = options.target ?? ("window" in globalThis ? window : null);
    if (!target) {
      throw new HostRequestError("HOST_UNAVAILABLE", "No window. connectHost runs in a browser frame.");
    }
    const acceptSource = options.acceptSource ?? ((source) => source === target.parent);
    const requestTimeoutMs = options.requestTimeoutMs ?? GUEST_REQUEST_TIMEOUT_MS;
    const readyListeners = /* @__PURE__ */ new Set();
    const directoryListeners = /* @__PURE__ */ new Set();
    const sessionListeners = /* @__PURE__ */ new Set();
    const lifecycleListeners = /* @__PURE__ */ new Set();
    const connectionListeners = /* @__PURE__ */ new Set();
    const settingsListeners = /* @__PURE__ */ new Set();
    const itemListeners = /* @__PURE__ */ new Set();
    const blockListeners = /* @__PURE__ */ new Set();
    const serviceEventListeners = /* @__PURE__ */ new Set();
    const statusControlListeners = /* @__PURE__ */ new Set();
    const popoverClosedListeners = /* @__PURE__ */ new Set();
    const lateGenerateListeners = /* @__PURE__ */ new Set();
    const unclaimedLateGenerate = [];
    let resolveHandler = null;
    let actionHandler = null;
    const fileOpenListeners = /* @__PURE__ */ new Set();
    const fileSavedListeners = /* @__PURE__ */ new Set();
    let fileSnapshotHandler = null;
    let lastFile = null;
    let saveShortcutInstalled = false;
    const pending = /* @__PURE__ */ new Map();
    const workspaceListeners = /* @__PURE__ */ new Map();
    const shellsListeners = /* @__PURE__ */ new Map();
    let disposed = false;
    const ids = { value: 0 };
    let lastReady = null;
    let lastLifecycle = null;
    let popoverPointerActive = false;
    let popoverFocusActive = false;
    let popoverActivityReported = null;
    let microphone = null;
    const lifecycleFromSession = (session) => {
      if (!session)
        return null;
      return {
        sessionId: session.id,
        phase: session.busy ? "started" : "completed"
      };
    };
    const post = (message) => {
      target.parent.postMessage(message, "*");
    };
    const listenForLateGenerate = () => {
      if (disposed || target.parent === target || lateGenerateListeners.size === 0 || lastReady?.features?.lateGenerateResults !== true)
        return;
      post({ channel: OPENCHAMBER_SDK_CHANNEL, v: OPENCHAMBER_SDK_API_VERSION, type: "generate-late-listen" });
    };
    const emit = (listeners, value) => {
      for (const listener of listeners) {
        try {
          listener(value);
        } catch (error) {
          console.error(error);
        }
      }
    };
    const onMessage = (event) => {
      if (!(event instanceof MessageEvent))
        return;
      if (!acceptSource(event.source))
        return;
      const message = readHostMessage(event.data);
      if (!message)
        return;
      if (message.type === "workspace") {
        const listener = workspaceListeners.get(message.payload.subscriptionId);
        if (listener)
          emit([listener], message.payload.snapshot);
        return;
      }
      if (message.type === "shells") {
        const listener = shellsListeners.get(message.payload.subscriptionId);
        if (listener)
          emit([listener], message.payload.snapshot);
        return;
      }
      if (message.type === "microphone-audio") {
        microphone?.queue.push(message.payload.samples);
        return;
      }
      if (message.type === "microphone-ended") {
        const open = microphone;
        if (!open)
          return;
        microphone = null;
        open.release();
        emit(open.endedListeners, message.payload.reason);
        return;
      }
      if (message.type === "ready") {
        lastReady = message.payload;
        lastLifecycle = lifecycleFromSession(message.payload.session);
        emit(readyListeners, message.payload);
        emit(directoryListeners, message.payload.directory);
        emit(sessionListeners, message.payload.session);
        if (lastLifecycle) {
          emit(lifecycleListeners, lastLifecycle);
        }
        emit(connectionListeners, message.payload.connection);
        emit(settingsListeners, message.payload.settings);
        emit(itemListeners, message.payload.item);
        if (message.payload.block)
          emit(blockListeners, message.payload.block);
        listenForLateGenerate();
        return;
      }
      if (message.type === "service-event") {
        emit(serviceEventListeners, message.payload);
        return;
      }
      if (message.type === "generate-late") {
        if (lateGenerateListeners.size === 0)
          unclaimedLateGenerate.push(message.payload);
        else
          emit(lateGenerateListeners, message.payload);
        return;
      }
      if (message.type === "directory") {
        if (lastReady) {
          lastReady = { ...lastReady, directory: message.payload.directory };
        }
        emit(directoryListeners, message.payload.directory);
        return;
      }
      if (message.type === "session") {
        if (lastReady) {
          lastReady = { ...lastReady, session: message.payload.session };
        }
        if (!message.payload.session) {
          lastLifecycle = null;
        } else if (lastLifecycle?.sessionId !== message.payload.session.id) {
          lastLifecycle = lifecycleFromSession(message.payload.session);
        }
        emit(sessionListeners, message.payload.session);
        return;
      }
      if (message.type === "session-lifecycle") {
        lastLifecycle = message.payload;
        emit(lifecycleListeners, message.payload);
        return;
      }
      if (message.type === "connection") {
        if (lastReady) {
          lastReady = { ...lastReady, connection: message.payload.connection };
        }
        emit(connectionListeners, message.payload.connection);
        return;
      }
      if (message.type === "settings") {
        if (lastReady) {
          lastReady = { ...lastReady, settings: message.payload.settings };
        }
        emit(settingsListeners, message.payload.settings);
        return;
      }
      if (message.type === "item") {
        if (lastReady) {
          lastReady = { ...lastReady, item: message.payload.item };
        }
        emit(itemListeners, message.payload.item);
        const receipt = event.ports[0];
        receipt?.postMessage(null);
        receipt?.close();
        return;
      }
      if (message.type === "status-control-event") {
        emit(statusControlListeners, message.payload);
        return;
      }
      if (message.type === "popover-closed") {
        emit(popoverClosedListeners, message.payload);
        return;
      }
      if (message.type === "action") {
        const answer = (payload) => {
          if (!disposed)
            post({
              channel: OPENCHAMBER_SDK_CHANNEL,
              v: OPENCHAMBER_SDK_API_VERSION,
              type: "action-result",
              id: message.id,
              payload
            });
        };
        const handler = actionHandler;
        if (!handler) {
          answer({ ok: false, error: "This extension does not handle background actions." });
          return;
        }
        Promise.resolve().then(() => handler(message.payload)).then(() => answer({ ok: true }), (error) => {
          const text2 = (error instanceof Error ? error.message : String(error)).trim();
          answer({ ok: false, error: (text2 || "Action failed.").slice(0, GUEST_RESOLVE_ERROR_MAX) });
        });
        return;
      }
      if (message.type === "file-open") {
        const next = message.payload;
        if (lastFile && sameFileEditorDocument(lastFile, next))
          return;
        lastFile = next;
        emit(fileOpenListeners, message.payload);
        return;
      }
      if (message.type === "file-saved") {
        emit(fileSavedListeners, message.payload.version);
        return;
      }
      if (message.type === "file-snapshot") {
        const answer = (payload) => {
          if (!disposed)
            post({
              channel: OPENCHAMBER_SDK_CHANNEL,
              v: OPENCHAMBER_SDK_API_VERSION,
              type: "file-snapshot-result",
              id: message.id,
              payload
            });
        };
        const fail = (text2) => answer({ error: (text2.trim() || "Could not read the edited file.").slice(0, GUEST_RESOLVE_ERROR_MAX) });
        const handler = fileSnapshotHandler;
        if (!handler) {
          fail("This extension does not edit files.");
          return;
        }
        Promise.resolve().then(() => handler(message.payload.purpose)).then((snapshot) => {
          if (fileEditorPayloadSize(snapshot) > GUEST_FILE_EDITOR_CONTENT_MAX) {
            fail(`The file is over ${GUEST_FILE_EDITOR_CONTENT_MAX} ${"bytes" in snapshot ? "bytes" : "characters"}.`);
            return;
          }
          if (snapshot.version.length > GUEST_FILE_EDITOR_VERSION_MAX) {
            fail(`The snapshot version is over ${GUEST_FILE_EDITOR_VERSION_MAX} characters.`);
            return;
          }
          answer({ snapshot: "bytes" in snapshot ? { bytes: snapshot.bytes, version: snapshot.version } : { content: snapshot.content, version: snapshot.version } });
        }, (error) => fail(error instanceof Error ? error.message : String(error)));
        return;
      }
      if (message.type === "resolve") {
        const answer = (payload) => {
          post({
            channel: OPENCHAMBER_SDK_CHANNEL,
            v: OPENCHAMBER_SDK_API_VERSION,
            type: "resolve-result",
            id: message.id,
            payload
          });
        };
        const handler = resolveHandler;
        if (!handler) {
          answer({ error: "This extension does not resolve commands." });
          return;
        }
        Promise.resolve().then(() => handler(message.payload)).then((item) => answer({ item: item ? clampAttachRequest(item) : null }), (error) => {
          const text2 = (error instanceof Error ? error.message : String(error)).trim();
          answer({ error: (text2 || "Command failed.").slice(0, GUEST_RESOLVE_ERROR_MAX) });
        });
        return;
      }
      const waiter = pending.get(message.id);
      if (!waiter)
        return;
      clearTimeout(waiter.timer);
      pending.delete(message.id);
      if (message.ok) {
        waiter.resolve(message.payload);
        return;
      }
      waiter.reject(new HostRequestError(message.code, message.error));
    };
    target.addEventListener("message", onMessage);
    post({
      channel: OPENCHAMBER_SDK_CHANNEL,
      v: OPENCHAMBER_SDK_API_VERSION,
      type: "hello"
    });
    const send = (message, timeoutMs = requestTimeoutMs) => {
      if (disposed || target.parent === target) {
        return Promise.reject(new HostRequestError("HOST_UNAVAILABLE", "No host frame. This page is not in an iframe."));
      }
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
          pending.delete(message.id);
          reject(new HostRequestError("HOST_TIMEOUT", "Host did not answer in time."));
        }, timeoutMs);
        pending.set(message.id, { resolve, reject, timer });
        post(message);
      });
    };
    const request = (message) => send(message).then(() => void 0);
    const envelope = { channel: OPENCHAMBER_SDK_CHANNEL, v: OPENCHAMBER_SDK_API_VERSION };
    const notify = (message) => {
      if (!disposed && target.parent !== target)
        post(message);
    };
    const requestFileSave = () => notify({ ...envelope, type: "file-save" });
    const postMicrophoneClose = () => {
      if (!disposed && target.parent !== target)
        post({ ...envelope, type: "microphone-close", id: nextId(ids) });
    };
    const openMicrophone = async () => {
      if (microphone)
        throw new HostRequestError("HOST_REJECTED", "The microphone is already open in this frame.");
      if (lastReady?.features?.microphone !== true) {
        throw new HostRequestError("UNSUPPORTED", "This OpenChamber cannot share the microphone with extensions.");
      }
      const AudioContextCtor = globalThis.AudioContext;
      if (typeof AudioContextCtor !== "function")
        throw new HostRequestError("UNSUPPORTED", "This frame has no Web Audio.");
      const context = new AudioContextCtor();
      if (context.sampleRate < GUEST_MICROPHONE_SAMPLE_RATE_MIN || context.sampleRate > GUEST_MICROPHONE_SAMPLE_RATE_MAX) {
        void context.close().catch(() => void 0);
        throw new HostRequestError("UNSUPPORTED", `Audio at ${context.sampleRate} Hz is not supported.`);
      }
      const resumed = context.state === "suspended" ? context.resume().catch(() => void 0) : void 0;
      const queue = createSampleQueue(Math.round(context.sampleRate / 4));
      const processor = context.createScriptProcessor(1024, 1, 1);
      processor.onaudioprocess = (event) => queue.pull(event.outputBuffer.getChannelData(0));
      const destination = context.createMediaStreamDestination();
      processor.connect(destination);
      const endedListeners = /* @__PURE__ */ new Set();
      const open = {
        queue,
        endedListeners,
        release: () => {
          processor.onaudioprocess = null;
          processor.disconnect();
          queue.clear();
          for (const track of destination.stream.getTracks())
            track.stop();
          void context.close().catch(() => void 0);
        }
      };
      microphone = open;
      try {
        const result = await send({ ...envelope, type: "microphone-open", id: nextId(ids), payload: { sampleRate: context.sampleRate } }, GUEST_MICROPHONE_OPEN_TIMEOUT_MS);
        if (!result || !("opened" in result) || result.opened !== true) {
          throw new HostRequestError("HOST_REJECTED", "Host did not open the microphone.");
        }
        await resumed;
        if (microphone !== open)
          throw new HostRequestError("DISCONNECTED", "The microphone closed while it was opening.");
      } catch (error) {
        if (microphone === open)
          microphone = null;
        open.release();
        postMicrophoneClose();
        throw error;
      }
      return {
        stream: destination.stream,
        close: () => {
          if (microphone !== open)
            return;
          microphone = null;
          open.release();
          postMicrophoneClose();
        },
        onEnded: (listener) => {
          endedListeners.add(listener);
          return () => {
            endedListeners.delete(listener);
          };
        }
      };
    };
    const onSaveShortcut = (event) => {
      if (!isKeyEvent(event) || !isSaveShortcut(event))
        return;
      event.preventDefault();
      requestFileSave();
    };
    const onPopoverEscape = (event) => {
      if (!isKeyEvent(event) || event.key !== "Escape" || lastReady?.surface !== "popover" || !lastReady.popover)
        return;
      event.preventDefault();
      void closePopover(lastReady.popover.id, "escape").catch(() => void 0);
    };
    const reportPopoverActivity = () => {
      const popover = lastReady?.surface === "popover" ? lastReady.popover : void 0;
      if (!popover)
        return;
      const active2 = popoverPointerActive || popoverFocusActive;
      if (popoverActivityReported === active2)
        return;
      popoverActivityReported = active2;
      void setPopoverAnchorActive(popover.id, active2).catch(() => void 0);
    };
    const onPopoverPointerOver = () => {
      if (lastReady?.surface !== "popover" || popoverPointerActive)
        return;
      popoverPointerActive = true;
      reportPopoverActivity();
    };
    const onPopoverPointerOut = (event) => {
      if (lastReady?.surface !== "popover" || event.relatedTarget !== null || !popoverPointerActive)
        return;
      popoverPointerActive = false;
      reportPopoverActivity();
    };
    const onPopoverFocus = () => {
      if (lastReady?.surface !== "popover" || popoverFocusActive)
        return;
      popoverFocusActive = true;
      reportPopoverActivity();
    };
    const onPopoverBlur = () => {
      if (lastReady?.surface !== "popover" || !popoverFocusActive)
        return;
      popoverFocusActive = false;
      reportPopoverActivity();
    };
    const requireIdentity = (value, maximum = 1024) => {
      if (!value.trim() || value.length > maximum)
        throw new HostRequestError("HOST_REJECTED", `Identity must contain 1 to ${maximum} characters.`);
    };
    const subscribeWorkspace = async (query2, listener) => {
      if (query2.kind !== "projects")
        requireIdentity(query2.projectId);
      const subscriptionId = nextId(ids);
      workspaceListeners.set(subscriptionId, listener);
      try {
        await request({ ...envelope, type: "workspace-subscribe", id: nextId(ids), payload: { subscriptionId, query: query2 } });
      } catch (error) {
        workspaceListeners.delete(subscriptionId);
        if (!disposed)
          post({ ...envelope, type: "workspace-unsubscribe", id: nextId(ids), payload: { subscriptionId } });
        throw error;
      }
      return () => {
        if (!workspaceListeners.delete(subscriptionId) || disposed)
          return;
        post({ ...envelope, type: "workspace-unsubscribe", id: nextId(ids), payload: { subscriptionId } });
      };
    };
    const subscribeShells = async (scope, listener) => {
      if (scope.kind === "session")
        requireIdentity(scope.sessionId);
      if (scope.kind === "project")
        requireIdentity(scope.projectId);
      const subscriptionId = nextId(ids);
      shellsListeners.set(subscriptionId, listener);
      try {
        await request({ ...envelope, type: "shells-subscribe", id: nextId(ids), payload: { subscriptionId, scope } });
      } catch (error) {
        shellsListeners.delete(subscriptionId);
        if (!disposed)
          post({ ...envelope, type: "shells-unsubscribe", id: nextId(ids), payload: { subscriptionId } });
        throw error;
      }
      return () => {
        if (!shellsListeners.delete(subscriptionId) || disposed)
          return;
        post({ ...envelope, type: "shells-unsubscribe", id: nextId(ids), payload: { subscriptionId } });
      };
    };
    const storage = async (payload) => {
      if ("key" in payload && (payload.key.length === 0 || payload.key.length > GUEST_STORAGE_KEY_MAX)) {
        throw new HostRequestError("HOST_REJECTED", "Storage key must contain 1 to 128 characters.");
      }
      if (payload.op === "set" && !isJsonValue(payload.value)) {
        throw new HostRequestError("HOST_REJECTED", "Storage values must be JSON.");
      }
      if (payload.op === "set" && new TextEncoder().encode(JSON.stringify(payload.value)).length > GUEST_STORAGE_VALUE_BYTES) {
        throw new HostRequestError("HOST_REJECTED", "Storage value exceeds 64 KiB.");
      }
      if (payload.scope === "device" && lastReady?.features?.deviceStorage !== true) {
        throw new HostRequestError("UNSUPPORTED", "This host does not support device storage.");
      }
      const result = await send({ ...envelope, type: "storage", id: nextId(ids), payload });
      if (!result || !("storage" in result) || result.op !== payload.op)
        throw new HostRequestError("HOST_REJECTED", "Host did not return storage data.");
      return result;
    };
    const closePopover = (id, reason) => lastReady?.features?.popovers !== true && !(lastReady?.surface === "popover" && lastReady.popover?.id === id) ? Promise.reject(new HostRequestError("UNSUPPORTED", "This host does not support popovers.")) : request({ ...envelope, type: "popover-close", id: nextId(ids), payload: reason ? { id, reason } : { id } });
    const setPopoverAnchorActive = (id, active2) => lastReady?.features?.popovers !== true && !(lastReady?.surface === "popover" && lastReady.popover?.id === id) ? Promise.reject(new HostRequestError("UNSUPPORTED", "This host does not support popovers.")) : request({ ...envelope, type: "popover-anchor", id: nextId(ids), payload: { id, active: active2 } });
    target.addEventListener("keydown", onPopoverEscape, true);
    target.addEventListener("pointerover", onPopoverPointerOver);
    target.addEventListener("pointermove", onPopoverPointerOver);
    target.addEventListener("pointerout", onPopoverPointerOut);
    target.addEventListener("focus", onPopoverFocus);
    target.addEventListener("blur", onPopoverBlur);
    return {
      onAction: (handler) => {
        actionHandler = handler;
        return () => {
          if (actionHandler === handler)
            actionHandler = null;
        };
      },
      ...guestWorkspaceCalls(send, () => nextId(ids), requireIdentity, (message) => Promise.reject(new HostRequestError("HOST_REJECTED", message))),
      onProjects: (listener) => subscribeWorkspace({ kind: "projects" }, (snapshot) => {
        if (snapshot.kind === "projects")
          listener(snapshot);
      }),
      onWorktrees: (projectId, listener) => subscribeWorkspace({ kind: "worktrees", projectId }, (snapshot) => {
        if (snapshot.kind === "worktrees")
          listener(snapshot);
      }),
      onSessions: (projectId, listener) => subscribeWorkspace({ kind: "sessions", projectId }, (snapshot) => {
        if (snapshot.kind === "sessions")
          listener(snapshot);
      }),
      onRunningShells: (scope, listener) => subscribeShells(scope, listener),
      readShellOutput: async (shellId, options2) => {
        requireIdentity(shellId, GUEST_SHELL_ID_MAX);
        const cursor = options2?.cursor;
        if (cursor !== void 0 && (!Number.isInteger(cursor) || cursor < 0)) {
          throw new HostRequestError("HOST_REJECTED", "Shell output cursor must be a non-negative integer.");
        }
        const tailBytes = options2?.tailBytes;
        if (tailBytes !== void 0 && (!Number.isInteger(tailBytes) || tailBytes < 1 || tailBytes > GUEST_SHELL_OUTPUT_TAIL_MAX)) {
          throw new HostRequestError("HOST_REJECTED", `Shell output tailBytes must be an integer between 1 and ${GUEST_SHELL_OUTPUT_TAIL_MAX}.`);
        }
        const result = await send({ ...envelope, type: "shell-output", id: nextId(ids), payload: { shellId, cursor, tailBytes } });
        const output = result;
        if (!output || typeof output.output !== "string" || !Number.isFinite(output.cursor)) {
          throw new HostRequestError("HOST_REJECTED", "Host did not return shell output.");
        }
        return output;
      },
      stopShell: async (shellId) => {
        requireIdentity(shellId, GUEST_SHELL_ID_MAX);
        const result = await send({ ...envelope, type: "shell-stop", id: nextId(ids), payload: { shellId } });
        if (result?.stopped !== true)
          throw new HostRequestError("HOST_REJECTED", "Host did not stop the shell.");
        return { stopped: true };
      },
      openSession: async (sessionId, options2) => {
        requireIdentity(sessionId);
        await request({ ...envelope, type: "open-session", id: nextId(ids), payload: { sessionId, messageId: options2?.messageId } });
      },
      storage: {
        get: async (key, options2) => {
          const scope = deviceStorageScope(options2);
          const payload = { op: "get", key };
          if (scope)
            payload.scope = scope;
          const result = await storage(payload);
          return result.op === "get" && result.found ? result.value : void 0;
        },
        set: async (key, value, options2) => {
          const scope = deviceStorageScope(options2);
          const payload = { op: "set", key, value };
          if (scope)
            payload.scope = scope;
          await storage(payload);
        },
        delete: async (key, options2) => {
          const scope = deviceStorageScope(options2);
          const payload = { op: "delete", key };
          if (scope)
            payload.scope = scope;
          await storage(payload);
        },
        keys: async (options2) => {
          const scope = deviceStorageScope(options2);
          const payload = { op: "keys" };
          if (scope)
            payload.scope = scope;
          const result = await storage(payload);
          if (result.op !== "keys")
            throw new HostRequestError("HOST_REJECTED", "Expected storage keys.");
          return result.keys;
        }
      },
      onReady: (listener) => {
        readyListeners.add(listener);
        if (lastReady)
          listener(lastReady);
        return () => {
          readyListeners.delete(listener);
        };
      },
      onDirectory: (listener) => {
        directoryListeners.add(listener);
        if (lastReady)
          listener(lastReady.directory);
        return () => {
          directoryListeners.delete(listener);
        };
      },
      onSession: (listener) => {
        sessionListeners.add(listener);
        if (lastReady)
          listener(lastReady.session);
        return () => {
          sessionListeners.delete(listener);
        };
      },
      onSessionLifecycle: (listener) => {
        lifecycleListeners.add(listener);
        if (lastLifecycle)
          listener(lastLifecycle);
        return () => {
          lifecycleListeners.delete(listener);
        };
      },
      onConnection: (listener) => {
        connectionListeners.add(listener);
        if (lastReady)
          listener(lastReady.connection);
        return () => {
          connectionListeners.delete(listener);
        };
      },
      onSettings: (listener) => {
        settingsListeners.add(listener);
        if (lastReady)
          listener(lastReady.settings);
        return () => {
          settingsListeners.delete(listener);
        };
      },
      onItem: (listener) => {
        itemListeners.add(listener);
        if (lastReady)
          listener(lastReady.item);
        return () => {
          itemListeners.delete(listener);
        };
      },
      onBlock: (listener) => {
        blockListeners.add(listener);
        if (lastReady?.block)
          listener(lastReady.block);
        return () => {
          blockListeners.delete(listener);
        };
      },
      onServiceEvent: (listener) => {
        serviceEventListeners.add(listener);
        return () => {
          serviceEventListeners.delete(listener);
        };
      },
      onStatusControl: (listener) => {
        statusControlListeners.add(listener);
        return () => {
          statusControlListeners.delete(listener);
        };
      },
      onPopoverClosed: (listener) => {
        popoverClosedListeners.add(listener);
        return () => {
          popoverClosedListeners.delete(listener);
        };
      },
      setStatusControls: (controls) => {
        if (lastReady?.features?.statusControls !== true) {
          return Promise.reject(new HostRequestError("UNSUPPORTED", "This host does not support status controls."));
        }
        if (!isGuestStatusControls(controls)) {
          return Promise.reject(new HostRequestError("HOST_REJECTED", "Status controls must have unique bounded ids and valid selected options."));
        }
        return request({ ...envelope, type: "status-controls", id: nextId(ids), payload: { controls } });
      },
      openPopover: (payload) => {
        if (lastReady?.features?.popovers !== true) {
          return Promise.reject(new HostRequestError("UNSUPPORTED", "This host does not support popovers."));
        }
        if (!isGuestPopoverRequest(payload)) {
          return Promise.reject(new HostRequestError("HOST_REJECTED", "Popover requests need bounded geometry and JSON data."));
        }
        return request({ ...envelope, type: "popover-open", id: nextId(ids), payload });
      },
      closePopover,
      setPopoverAnchorActive,
      onResolve: (handler) => {
        resolveHandler = handler;
        return () => {
          if (resolveHandler === handler)
            resolveHandler = null;
        };
      },
      toast: (payload) => {
        const message = payload.message.trim();
        if (!message || message.length > GUEST_TOAST_MAX) {
          return Promise.reject(new HostRequestError("HOST_REJECTED", `Toast message must contain 1 to ${GUEST_TOAST_MAX} characters.`));
        }
        if (payload.copy && payload.copy !== true && (!payload.copy.text.length || payload.copy.text.length > GUEST_CLIPBOARD_TEXT_MAX)) {
          return Promise.reject(new HostRequestError("HOST_REJECTED", `Toast copy text must contain 1 to ${GUEST_CLIPBOARD_TEXT_MAX} characters.`));
        }
        return request({
          channel: OPENCHAMBER_SDK_CHANNEL,
          v: OPENCHAMBER_SDK_API_VERSION,
          type: "toast",
          id: nextId(ids),
          payload: { ...payload, message }
        });
      },
      openUrl: (url) => request({
        channel: OPENCHAMBER_SDK_CHANNEL,
        v: OPENCHAMBER_SDK_API_VERSION,
        type: "open-url",
        id: nextId(ids),
        payload: { url }
      }),
      ...guestNavigationCalls(request, () => nextId(ids), (message) => Promise.reject(new HostRequestError("HOST_REJECTED", message))),
      answerBlock: (text2) => request({
        channel: OPENCHAMBER_SDK_CHANNEL,
        v: OPENCHAMBER_SDK_API_VERSION,
        type: "block-answer",
        id: nextId(ids),
        payload: { text: text2.trim().slice(0, GUEST_BLOCK_ANSWER_MAX) }
      }),
      writeClipboard: (text2) => request({
        channel: OPENCHAMBER_SDK_CHANNEL,
        v: OPENCHAMBER_SDK_API_VERSION,
        type: "clipboard-write",
        id: nextId(ids),
        payload: { text: text2 }
      }),
      compose: (payload) => request({
        channel: OPENCHAMBER_SDK_CHANNEL,
        v: OPENCHAMBER_SDK_API_VERSION,
        type: "compose",
        id: nextId(ids),
        payload
      }),
      attach: (payload) => request({
        channel: OPENCHAMBER_SDK_CHANNEL,
        v: OPENCHAMBER_SDK_API_VERSION,
        type: "attach",
        id: nextId(ids),
        payload: clampAttachRequest(payload)
      }),
      startSession: async (payload) => {
        if (payload.projectId !== void 0)
          requireIdentity(payload.projectId);
        const worktree = payload.worktree;
        if (worktree && worktree !== true) {
          if (worktree.kind === "existing")
            requireIdentity(worktree.directory);
          else {
            if (worktree.name !== void 0)
              requireIdentity(worktree.name, 200);
            if (worktree.baseBranch !== void 0)
              requireIdentity(worktree.baseBranch, 200);
          }
        }
        const result = await send({
          channel: OPENCHAMBER_SDK_CHANNEL,
          v: OPENCHAMBER_SDK_API_VERSION,
          type: "start-session",
          id: nextId(ids),
          payload: clampStartSessionRequest(payload)
        }, options.requestTimeoutMs ?? 18e4);
        if (!isStartSessionResult(result)) {
          throw new HostRequestError("HOST_REJECTED", "Host did not return a session.");
        }
        return result;
      },
      prompt: (payload) => send({
        channel: OPENCHAMBER_SDK_CHANNEL,
        v: OPENCHAMBER_SDK_API_VERSION,
        type: "prompt",
        id: nextId(ids),
        payload: clampPromptRequest(payload)
      }).then((result) => {
        if (!isPromptResult(result)) {
          throw new HostRequestError("HOST_REJECTED", "Host did not return a prompt result.");
        }
        return result;
      }),
      ...guestSessionLinkCalls(request, () => nextId(ids), (code, message) => Promise.reject(new HostRequestError(code, message)), () => lastReady?.features?.sessionLinks === true),
      close: () => request({
        channel: OPENCHAMBER_SDK_CHANNEL,
        v: OPENCHAMBER_SDK_API_VERSION,
        type: "close",
        id: nextId(ids)
      }),
      oauthStart: () => request({
        channel: OPENCHAMBER_SDK_CHANNEL,
        v: OPENCHAMBER_SDK_API_VERSION,
        type: "oauth-start",
        id: nextId(ids)
      }),
      oauthDisconnect: () => request({
        channel: OPENCHAMBER_SDK_CHANNEL,
        v: OPENCHAMBER_SDK_API_VERSION,
        type: "oauth-disconnect",
        id: nextId(ids)
      }),
      request: (payload) => (isGuestRequestPath(payload.path) ? send({
        channel: OPENCHAMBER_SDK_CHANNEL,
        v: OPENCHAMBER_SDK_API_VERSION,
        type: "request",
        id: nextId(ids),
        payload
      }) : rejectBadPath()).then((result) => {
        if (!isGuestRequestResult(result)) {
          throw new HostRequestError("HOST_REJECTED", "Host request result was empty.");
        }
        return result;
      }),
      serviceRequest: guestServiceRequestCall(send, () => nextId(ids), (code, message) => Promise.reject(new HostRequestError(code, message)), rejectBadPath, () => lastReady?.features?.serviceBytes === true),
      serviceStatus: () => send({
        channel: OPENCHAMBER_SDK_CHANNEL,
        v: OPENCHAMBER_SDK_API_VERSION,
        type: "service-status",
        id: nextId(ids)
      }).then((result) => {
        if (!isServiceStatusResult(result)) {
          throw new HostRequestError("HOST_REJECTED", "Host did not return service status.");
        }
        return result;
      }),
      readFile: (path) => (isGuestFilePath(path) ? send({
        channel: OPENCHAMBER_SDK_CHANNEL,
        v: OPENCHAMBER_SDK_API_VERSION,
        type: "file-read",
        id: nextId(ids),
        payload: { path }
      }) : rejectBadFilePath()).then((result) => {
        if (!isFileReadResult(result)) {
          throw new HostRequestError("HOST_REJECTED", "Host did not return file content.");
        }
        return result;
      }),
      writeFile: (path, content) => {
        if (!isGuestFilePath(path)) {
          return rejectBadFilePath();
        }
        if (content.length > GUEST_FILE_CONTENT_MAX) {
          return Promise.reject(new HostRequestError("FILE_TOO_LARGE", `Content is over ${GUEST_FILE_CONTENT_MAX} characters.`));
        }
        return send({
          channel: OPENCHAMBER_SDK_CHANNEL,
          v: OPENCHAMBER_SDK_API_VERSION,
          type: "file-write",
          id: nextId(ids),
          payload: { path, content }
        }).then((result) => {
          if (!isFileWriteResult(result)) {
            throw new HostRequestError("HOST_REJECTED", "Host did not confirm the write.");
          }
          return result;
        });
      },
      listDir: (path) => (isGuestFilePath(path) ? send({
        channel: OPENCHAMBER_SDK_CHANNEL,
        v: OPENCHAMBER_SDK_API_VERSION,
        type: "file-list",
        id: nextId(ids),
        payload: { path }
      }) : rejectBadFilePath()).then((result) => {
        if (!isFileListResult(result)) {
          throw new HostRequestError("HOST_REJECTED", "Host did not return directory entries.");
        }
        return result;
      }),
      stat: (path) => (isGuestFilePath(path) ? send({
        channel: OPENCHAMBER_SDK_CHANNEL,
        v: OPENCHAMBER_SDK_API_VERSION,
        type: "file-stat",
        id: nextId(ids),
        payload: { path }
      }) : rejectBadFilePath()).then((result) => {
        if (!isFileStatResult(result)) {
          throw new HostRequestError("HOST_REJECTED", "Host did not return file status.");
        }
        return result;
      }),
      generate: (input) => {
        const prompt = input.prompt.trim();
        const system = input.system?.trim();
        if (prompt.length === 0 || prompt.length > GUEST_GENERATE_PROMPT_MAX) {
          return Promise.reject(new HostRequestError("HOST_REJECTED", `Prompt must be 1 to ${GUEST_GENERATE_PROMPT_MAX} characters.`));
        }
        if (system !== void 0 && (system.length === 0 || system.length > GUEST_GENERATE_SYSTEM_MAX)) {
          return Promise.reject(new HostRequestError("HOST_REJECTED", `System prompt must be 1 to ${GUEST_GENERATE_SYSTEM_MAX} characters.`));
        }
        const maxOutputTokens = input.maxOutputTokens === void 0 ? void 0 : Math.min(GUEST_GENERATE_OUTPUT_TOKENS_MAX, Math.max(1, Math.floor(input.maxOutputTokens)));
        if (maxOutputTokens !== void 0 && !Number.isFinite(maxOutputTokens)) {
          return Promise.reject(new HostRequestError("HOST_REJECTED", "maxOutputTokens must be a number."));
        }
        const payload = { prompt };
        if (system !== void 0)
          payload.system = system;
        if (maxOutputTokens !== void 0)
          payload.maxOutputTokens = maxOutputTokens;
        return send({
          channel: OPENCHAMBER_SDK_CHANNEL,
          v: OPENCHAMBER_SDK_API_VERSION,
          type: "generate",
          id: nextId(ids),
          payload
        }, options.requestTimeoutMs ?? GUEST_GENERATE_TIMEOUT_MS).then((result) => {
          if (!isGenerateResult(result)) {
            throw new HostRequestError("HOST_REJECTED", "Host did not return generated text.");
          }
          return result;
        });
      },
      onLateGenerateResult: (listener) => {
        lateGenerateListeners.add(listener);
        for (const result of unclaimedLateGenerate.splice(0))
          emit([listener], result);
        listenForLateGenerate();
        return () => {
          lateGenerateListeners.delete(listener);
        };
      },
      openMicrophone,
      setBadge: (count) => request({
        channel: OPENCHAMBER_SDK_CHANNEL,
        v: OPENCHAMBER_SDK_API_VERSION,
        type: "badge",
        id: nextId(ids),
        payload: { count: clampBadgeCount(count) }
      }),
      setHeight: (height) => request({
        channel: OPENCHAMBER_SDK_CHANNEL,
        v: OPENCHAMBER_SDK_API_VERSION,
        type: "resize",
        id: nextId(ids),
        payload: { height: clampFrameHeight(height) }
      }),
      onFileOpen: (listener) => {
        fileOpenListeners.add(listener);
        if (!saveShortcutInstalled) {
          saveShortcutInstalled = true;
          target.addEventListener("keydown", onSaveShortcut, true);
        }
        if (lastFile)
          listener(lastFile);
        return () => {
          fileOpenListeners.delete(listener);
        };
      },
      onFileSnapshot: (handler) => {
        fileSnapshotHandler = handler;
        return () => {
          if (fileSnapshotHandler === handler)
            fileSnapshotHandler = null;
        };
      },
      onFileSaved: (listener) => {
        fileSavedListeners.add(listener);
        return () => {
          fileSavedListeners.delete(listener);
        };
      },
      reportFileChange: (change) => notify({ ...envelope, type: "file-change", payload: { dirty: change.dirty, edited: change.edited } }),
      requestFileSave,
      reportFileUnsupported: () => notify({ ...envelope, type: "file-unsupported" }),
      dispose: () => {
        for (const subscriptionId of workspaceListeners.keys()) {
          post({ ...envelope, type: "workspace-unsubscribe", id: nextId(ids), payload: { subscriptionId } });
        }
        workspaceListeners.clear();
        for (const subscriptionId of shellsListeners.keys()) {
          post({ ...envelope, type: "shells-unsubscribe", id: nextId(ids), payload: { subscriptionId } });
        }
        shellsListeners.clear();
        if (microphone) {
          postMicrophoneClose();
          microphone.release();
          microphone = null;
        }
        disposed = true;
        resolveHandler = null;
        actionHandler = null;
        fileSnapshotHandler = null;
        fileOpenListeners.clear();
        fileSavedListeners.clear();
        if (saveShortcutInstalled)
          target.removeEventListener("keydown", onSaveShortcut, true);
        target.removeEventListener("message", onMessage);
        target.removeEventListener("keydown", onPopoverEscape, true);
        target.removeEventListener("pointerover", onPopoverPointerOver);
        target.removeEventListener("pointermove", onPopoverPointerOver);
        target.removeEventListener("pointerout", onPopoverPointerOut);
        target.removeEventListener("focus", onPopoverFocus);
        target.removeEventListener("blur", onPopoverBlur);
        for (const waiter of pending.values()) {
          clearTimeout(waiter.timer);
          waiter.reject(new HostRequestError("HOST_UNAVAILABLE", "Host client was disposed."));
        }
        pending.clear();
        readyListeners.clear();
        directoryListeners.clear();
        sessionListeners.clear();
        lifecycleListeners.clear();
        connectionListeners.clear();
        settingsListeners.clear();
        itemListeners.clear();
        blockListeners.clear();
        serviceEventListeners.clear();
        statusControlListeners.clear();
        popoverClosedListeners.clear();
        lateGenerateListeners.clear();
        unclaimedLateGenerate.length = 0;
      }
    };
  };

  // node_modules/.pnpm/@openchamber+sdk@2.9.1/node_modules/@openchamber/sdk/dist/service-providers.js
  var BROWSER_CONTROL_ACTIONS = [
    "browser.open",
    "browser.snapshot",
    "browser.click",
    "browser.type",
    "browser.select",
    "browser.scroll",
    "browser.back",
    "browser.forward",
    "browser.inspect",
    "browser.capture",
    "browser.resize",
    "browser.close"
  ];
  var BROWSER_PROVIDER_IDLE_MS = 10 * 6e4;
  var CONTROL_ACTIONS = new Set(BROWSER_CONTROL_ACTIONS);
  var SOURCE_CONTROL_PROVIDER_IDLE_MS = 10 * 6e4;
  var NOTIFICATIONS_PROVIDER_IDLE_MS = 10 * 6e4;
  var TRACKER_PROVIDER_IDLE_MS = 10 * 6e4;
  var QUOTA_PROVIDER_IDLE_MS = 10 * 6e4;

  // node_modules/.pnpm/@openchamber+sdk@2.9.1/node_modules/@openchamber/sdk/dist/service-surface.js
  var SURFACE_CONTROLLERS = ["none", "agent", "user"];
  var CONTROLLERS = new Set(SURFACE_CONTROLLERS);

  // node_modules/.pnpm/chamberpets@https+++codeload.github.com+pennytir+ChamberPets+tar.gz+3d70e9559111580e39a_2615db509efd1254e1d0bd108e9d227b/node_modules/chamberpets/src/index.ts
  var PET_SIZE_MIN = 48;
  var PET_SIZE_MAX = 72;
  var PET_TITLE_MAX = 60;
  var PET_RAM_MAX = 8 * 1024 * 1024;
  var FACE = /^(?:[a-zA-Z0-9][a-zA-Z0-9._/-]*)\.(?:svg|png)$/i;
  var readPetContribution = (value) => {
    if (!value || typeof value !== "object") return null;
    const record = value;
    if (typeof record.face !== "string" || !FACE.test(record.face) || record.face.includes("..")) return null;
    const spec = { face: record.face };
    if (record.title !== void 0) {
      if (typeof record.title !== "string") return null;
      const title = record.title.trim();
      if (title.length < 1 || title.length > PET_TITLE_MAX) return null;
      spec.title = title;
    }
    if (record.size !== void 0) {
      if (typeof record.size !== "number" || !Number.isInteger(record.size)) return null;
      if (record.size < PET_SIZE_MIN || record.size > PET_SIZE_MAX) return null;
      spec.size = record.size;
    }
    return spec;
  };
  var popOut = (state) => ({
    open: true,
    panelOpen: false,
    pets: state.pets
  });

  // node_modules/.pnpm/@openchamber+sdk@2.9.1/node_modules/@openchamber/sdk/dist/ui/theme.js
  var TOKEN_VARS = [
    ["--oc-bg", "background"],
    ["--oc-elevated", "elevated"],
    ["--oc-fg", "foreground"],
    ["--oc-muted", "muted"],
    ["--oc-subtle", "subtle"],
    ["--oc-border", "border"],
    ["--oc-hover", "hover"],
    ["--oc-selection", "selection"],
    ["--oc-focus", "focus"],
    ["--oc-primary", "primary"],
    ["--oc-muted-surface", "mutedSurface"],
    ["--oc-elevated-fg", "elevatedForeground"],
    ["--oc-active", "active"],
    ["--oc-selection-fg", "selectionForeground"],
    ["--oc-primary-fg", "primaryForeground"],
    ["--oc-primary-text", "primaryText"],
    ["--oc-success-text", "successText"],
    ["--oc-warning-text", "warningText"],
    ["--oc-error-text", "errorText"],
    ["--oc-info-text", "infoText"],
    ["--oc-success", "success"],
    ["--oc-warning", "warning"],
    ["--oc-error", "error"],
    ["--oc-info", "info"],
    ["--oc-font", "font"],
    ["--oc-mono", "mono"],
    ["--oc-radius", "radius"],
    ["--surface-background", "background"],
    ["--surface-elevated", "elevated"],
    ["--surface-foreground", "foreground"],
    ["--surface-muted-foreground", "muted"],
    ["--surface-subtle", "subtle"],
    ["--interactive-border", "border"],
    ["--interactive-hover", "hover"],
    ["--interactive-selection", "selection"],
    ["--interactive-focus-ring", "focus"],
    ["--primary", "primary"],
    ["--surface-muted", "mutedSurface"],
    ["--surface-elevated-foreground", "elevatedForeground"],
    ["--interactive-active", "active"],
    ["--interactive-selection-foreground", "selectionForeground"],
    ["--primary-foreground", "primaryForeground"],
    ["--primary-text", "primaryText"],
    ["--success-text", "successText"],
    ["--warning-text", "warningText"],
    ["--error-text", "errorText"],
    ["--info-text", "infoText"],
    ["--status-success", "success"],
    ["--status-warning", "warning"],
    ["--status-error", "error"],
    ["--status-info", "info"],
    ["--font-sans", "font"],
    ["--font-mono", "mono"],
    ["--radius", "radius"]
  ];
  var SYNTAX_TOKEN_VARS = [
    ["--oc-syntax-keyword", "--syntax-keyword", "syntaxKeyword"],
    ["--oc-syntax-string", "--syntax-string", "syntaxString"],
    ["--oc-syntax-number", "--syntax-number", "syntaxNumber"],
    ["--oc-syntax-function", "--syntax-function", "syntaxFunction"],
    ["--oc-syntax-type", "--syntax-type", "syntaxType"],
    ["--oc-syntax-comment", "--syntax-comment", "syntaxComment"],
    ["--oc-syntax-variable", "--syntax-variable", "syntaxVariable"],
    ["--oc-syntax-operator", "--syntax-operator", "syntaxOperator"]
  ];
  var applyHostTheme = (theme, root2) => {
    root2.style.colorScheme = theme.mode;
    for (const [name, key] of TOKEN_VARS) {
      root2.style.setProperty(name, theme.tokens[key]);
    }
    for (const [alias, hostName, key] of SYNTAX_TOKEN_VARS) {
      const value = theme.tokens[key] ?? "";
      root2.style.setProperty(alias, value);
      root2.style.setProperty(hostName, value);
    }
    root2.style.setProperty("font-family", theme.tokens.font);
    root2.style.setProperty("font-size", theme.tokens.fontSize ?? "0.875rem");
    root2.style.setProperty("line-height", "1.45");
    root2.style.setProperty("color", theme.tokens.foreground);
  };
  var applyHostReady = (ctx, root2) => {
    applyHostTheme(ctx.theme, root2);
    if (root2.dataset) {
      root2.dataset.ocSurface = ctx.surface;
      root2.dataset.ocTheme = ctx.theme.mode;
    }
  };

  // node_modules/.pnpm/@openchamber+sdk@2.9.1/node_modules/@openchamber/sdk/dist/ui/style.js
  var OC_ALIAS = {
    "surface-background": "bg",
    "surface-elevated": "elevated",
    "surface-elevated-foreground": "elevated-fg",
    "surface-foreground": "fg",
    "surface-muted-foreground": "muted",
    "surface-muted": "muted-surface",
    "surface-subtle": "subtle",
    "interactive-border": "border",
    "interactive-hover": "hover",
    "interactive-active": "active",
    "interactive-selection": "selection",
    "interactive-selection-foreground": "selection-fg",
    "interactive-focus-ring": "focus",
    "primary": "primary",
    "primary-foreground": "primary-fg",
    "primary-text": "primary-text",
    "success-text": "success-text",
    "warning-text": "warning-text",
    "error-text": "error-text",
    "info-text": "info-text",
    "status-success": "success",
    "status-warning": "warning",
    "status-error": "error",
    "status-info": "info",
    "font-sans": "font",
    "font-mono": "mono",
    "radius": "radius"
  };
  var v = (name, fallback) => `var(--${name}, var(--oc-${OC_ALIAS[name]}, ${fallback}))`;
  var bg = v("surface-background", "transparent");
  var elevated = v("surface-elevated", "transparent");
  var elevatedFg = v("surface-elevated-foreground", "inherit");
  var fg = v("surface-foreground", "inherit");
  var muted = v("surface-muted-foreground", "gray");
  var secondary = v("surface-muted", "transparent");
  var border = v("interactive-border", "currentColor");
  var hover = v("interactive-hover", "transparent");
  var active = v("interactive-active", "transparent");
  var selection = v("interactive-selection", "transparent");
  var selectionFg = v("interactive-selection-foreground", "inherit");
  var primary = v("primary", "currentColor");
  var primaryText = v("primary-text", "inherit");
  var errorText = v("error-text", "inherit");
  var font = v("font-sans", "inherit");
  var mono = v("font-mono", "monospace");
  var radius = v("radius", "9px");
  var controlRadius = `calc(${radius} - 2px)`;
  var smallRadius = `calc(${radius} - 4px)`;
  var mix = (color, pct, base2 = "transparent") => `color-mix(in srgb, ${color} ${pct}%, ${base2})`;
  var focusFill = `background-image: linear-gradient(${hover}, ${hover});`;
  var field = (edge, width = "0.5px") => `box-shadow: inset 0 0 0 ${width} ${edge}, var(--oc-sdk-field-lift);`;
  var raised = "border-color: var(--oc-sdk-edge); box-shadow: var(--oc-sdk-raised-lift);";
  var litButton = "box-shadow: var(--oc-sdk-lit);";
  var darkLift = `inset 0 0.5px 0 0 ${mix(fg, 8)}, 0 1px 2px 0 rgb(0 0 0 / 0.4)`;
  var THEME_VARS = `
:root {
  --oc-sdk-edge: ${mix(fg, 16)};
  --oc-sdk-field-bg: ${elevated};
  --oc-sdk-raised-bg: ${bg};
  --oc-sdk-field-lift: inset 0 1px 2px 0 rgb(0 0 0 / 0.04);
  --oc-sdk-raised-lift: 0 1px 1.5px 0 rgb(0 0 0 / 0.08);
  --oc-sdk-lit: inset 0 1px 0 0 rgb(255 255 255 / 0.2), 0 1px 1.5px 0 rgb(0 0 0 / 0.1);
  --oc-sdk-float-edge: rgb(0 0 0 / 0.14);
  --oc-sdk-float: inset 0 1px 0 0 rgb(255 255 255 / 0.7), 0 1px 2px -0.5px rgb(0 0 0 / 0.06), 0 4px 8px -2px rgb(0 0 0 / 0.08), 0 12px 20px -4px rgb(0 0 0 / 0.06);
}
:root[data-oc-theme="dark"] {
  --oc-sdk-edge: ${mix(fg, 14)};
  --oc-sdk-field-bg: ${mix(bg, 50, elevated)};
  --oc-sdk-raised-bg: ${elevated};
  --oc-sdk-field-lift: ${darkLift};
  --oc-sdk-raised-lift: ${darkLift};
  --oc-sdk-lit: ${darkLift};
  --oc-sdk-float-edge: rgb(0 0 0 / 0.55);
  --oc-sdk-float: inset 0 1px 0 0 rgb(255 255 255 / 0.04), inset 0 0 0 0.5px rgb(255 255 255 / 0.08), 0 8px 16px 0 rgb(0 0 0 / 0.25), 0 4px 8px 0 rgb(0 0 0 / 0.25);
}`;
  var tone = (name) => {
    const color = v(`status-${name}`, "currentColor");
    return `
.oc-sdk[data-tone="${name}"], .oc-sdk [data-tone="${name}"] { --oc-sdk-tone: ${color}; --oc-sdk-tone-text: ${v(`${name}-text`, "inherit")}; }`;
  };
  var len = (px) => `calc(${px}rem / 14)`;
  var UI_SIZE_CSS = `
.oc-sdk { box-sizing: border-box; font-size: 0.875rem; line-height: 1.45; }
.oc-sdk *, .oc-sdk *::before, .oc-sdk *::after { box-sizing: border-box; }
/* :where() keeps the reset at zero specificity so every primitive class below overrides it. */
:where(.oc-sdk) :where(button, input, textarea), :where(button.oc-sdk, input.oc-sdk, textarea.oc-sdk) { font: inherit; color: inherit; margin: 0; }
:where(.oc-sdk) :where(button), :where(button.oc-sdk) { cursor: pointer; background: none; border: 0; padding: 0; }
.oc-sdk button:disabled, button.oc-sdk:disabled, .oc-sdk[aria-disabled="true"], .oc-sdk [aria-disabled="true"] { opacity: .5; pointer-events: none; }

.oc-sdk-btn { display: inline-flex; align-items: center; justify-content: center; gap: ${len(8)}; height: ${len(32)}; padding: 0 ${len(12)}; border: 1px solid transparent; font-size: 0.875rem; font-weight: 500; line-height: 1; white-space: nowrap; }
.oc-sdk-btn[data-size="sm"] { gap: ${len(6)}; height: ${len(28)}; padding: 0 ${len(10)}; font-size: 0.8125rem; }
.oc-sdk-btn[data-size="xs"] { gap: ${len(4)}; height: ${len(24)}; padding: 0 ${len(8)}; font-size: 0.75rem; }
.oc-sdk-btn[data-loading="true"] { opacity: .5; pointer-events: none; }
.oc-sdk-btn > .oc-sdk-spinner-ring { width: ${len(14)}; height: ${len(14)}; }

.oc-sdk-field { display: flex; flex-direction: column; gap: ${len(4)}; min-width: 0; }
.oc-sdk-field-label { font-size: 0.8125rem; font-weight: 500; }
.oc-sdk-field-note { font-size: 0.75rem; }
.oc-sdk-input { display: block; width: 100%; min-width: 0; height: ${len(32)}; padding: 0 ${len(10)}; border: 0; font-size: 0.875rem; line-height: 1.45; appearance: none; }
textarea.oc-sdk-input { height: auto; padding: ${len(8)} ${len(10)}; resize: vertical; }

.oc-sdk-search { position: relative; min-width: 0; }
.oc-sdk-search .oc-sdk-input { padding-left: ${len(34)}; padding-right: ${len(34)}; }
.oc-sdk-search-icon { position: absolute; left: ${len(11)}; top: 50%; transform: translateY(-50%); pointer-events: none; }
.oc-sdk-search-clear { position: absolute; right: ${len(6)}; top: 50%; transform: translateY(-50%); display: none; align-items: center; justify-content: center; width: ${len(24)}; height: ${len(24)}; }
.oc-sdk-search[data-active="true"] .oc-sdk-search-clear { display: inline-flex; }

.oc-sdk-select { position: relative; display: flex; flex-direction: column; gap: ${len(4)}; min-width: 0; }
.oc-sdk-trigger { display: inline-flex; align-items: center; gap: ${len(6)}; align-self: flex-start; width: auto; max-width: 100%; min-width: 0; height: ${len(28)}; padding: 0 ${len(10)}; border: 1px solid transparent; font-size: 0.8125rem; text-align: left; }
.oc-sdk-trigger-value { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.oc-sdk-trigger-chevron { flex: 0 0 auto; }
.oc-sdk-popup { position: fixed; z-index: 50; display: flex; flex-direction: column; gap: ${len(2)}; min-width: ${len(160)}; max-width: calc(100vw - ${len(16)}); max-height: min(${len(320)}, calc(100vh - ${len(16)})); overflow: auto; padding: ${len(4)}; border: 1px solid transparent; }
.oc-sdk-popup-search { flex: 0 0 auto; padding: ${len(2)} ${len(2)} ${len(4)}; }
.oc-sdk-popup-search .oc-sdk-input { height: ${len(28)}; font-size: 0.8125rem; }
.oc-sdk-option { display: flex; align-items: center; gap: ${len(8)}; width: 100%; padding: ${len(6)} ${len(8)}; font-size: 0.8125rem; text-align: left; }
.oc-sdk-option-label { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.oc-sdk-option-hint { flex: 0 0 auto; font-size: 0.75rem; }
.oc-sdk-option-check { flex: 0 0 auto; display: inline-flex; width: ${len(14)}; visibility: hidden; }
.oc-sdk-option[aria-selected="true"] > .oc-sdk-option-check { visibility: visible; }
.oc-sdk-popup-empty { padding: ${len(8)}; font-size: 0.8125rem; }

.oc-sdk-check { display: inline-flex; align-items: flex-start; gap: ${len(8)}; width: 100%; text-align: left; }
.oc-sdk-check-box { flex: 0 0 auto; display: inline-flex; align-items: center; justify-content: center; width: ${len(14)}; height: ${len(14)}; margin-top: ${len(3)}; border: 1px solid transparent; }
.oc-sdk-check-box > svg { display: none; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-box > svg { display: block; }
.oc-sdk-check-thumb { flex: 0 0 auto; position: relative; width: ${len(36)}; height: ${len(20)}; --oc-sdk-thumb-travel: ${len(16)}; }
.oc-sdk-check-thumb::after { content: ""; position: absolute; top: ${len(2)}; left: ${len(2)}; width: ${len(16)}; height: ${len(16)}; }
.oc-sdk-check-text { display: flex; flex-direction: column; min-width: 0; }
.oc-sdk-check-label { font-size: 0.875rem; }
.oc-sdk-check-desc { font-size: 0.75rem; }

.oc-sdk-tabs { display: inline-flex; gap: ${len(2)}; padding: ${len(2)}; max-width: 100%; overflow: auto; }
.oc-sdk-tab { display: inline-flex; align-items: center; gap: ${len(6)}; height: ${len(28)}; padding: 0 ${len(10)}; border: 1px solid transparent; font-size: 0.8125rem; font-weight: 500; white-space: nowrap; }
.oc-sdk-tab-count { font-size: 0.75rem; font-variant-numeric: tabular-nums; }

.oc-sdk-badge { display: inline-flex; align-items: center; padding: ${len(1)} ${len(6)}; font-size: ${len(11)}; font-weight: 500; line-height: ${len(16)}; white-space: nowrap; }

.oc-sdk-list { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
.oc-sdk-row { display: flex; align-items: center; gap: ${len(8)}; width: 100%; padding: ${len(6)} ${len(8)}; text-align: left; }
.oc-sdk-row-lead { flex: 0 0 auto; width: ${len(64)}; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 0.75rem; }
.oc-sdk-row-main { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; }
.oc-sdk-row-title { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.oc-sdk-row-sub { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 0.75rem; }
.oc-sdk-row-meta { flex: 0 0 auto; font-size: 0.75rem; font-variant-numeric: tabular-nums; }
.oc-sdk-list-empty { padding: ${len(16)} ${len(8)}; text-align: center; font-size: 0.8125rem; }

.oc-sdk-empty { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: ${len(4)}; padding: ${len(40)} ${len(16)}; text-align: center; }
.oc-sdk-empty-title { margin: 0; font-size: 0.8125rem; font-weight: 600; }
.oc-sdk-empty-body { margin: 0; max-width: 32rem; font-size: 0.8125rem; }
.oc-sdk-empty-action { margin-top: ${len(12)}; }

@keyframes oc-sdk-spin { to { transform: rotate(360deg); } }
.oc-sdk-spinner { display: inline-flex; align-items: center; gap: ${len(8)}; font-size: 0.8125rem; }
.oc-sdk-spinner-ring { width: ${len(16)}; height: ${len(16)}; border: 2px solid transparent; animation: oc-sdk-spin .8s linear infinite; }
.oc-sdk-spinner[data-size="sm"] .oc-sdk-spinner-ring { width: ${len(12)}; height: ${len(12)}; }

.oc-sdk-banner { display: flex; align-items: flex-start; gap: ${len(12)}; padding: ${len(8)} ${len(12)}; border: 1px solid transparent; }
.oc-sdk-banner-text { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: ${len(2)}; }
.oc-sdk-banner-title { font-size: 0.8125rem; font-weight: 500; }
.oc-sdk-banner-body { font-size: 0.8125rem; }
.oc-sdk-banner-action { flex: 0 0 auto; }

.oc-sdk-separator { display: flex; align-items: center; gap: ${len(8)}; width: 100%; margin: ${len(8)} 0; font-size: 0.75rem; }
.oc-sdk-separator::before, .oc-sdk-separator::after { content: ""; flex: 1 1 auto; height: 1px; }
.oc-sdk-separator[data-labeled="false"]::after { display: none; }
.oc-sdk-popup > .oc-sdk-separator { margin: ${len(4)} 0; }

.oc-sdk-progress { display: flex; flex-direction: column; gap: ${len(4)}; min-width: 0; }
.oc-sdk-progress-label { display: flex; justify-content: space-between; font-size: 0.75rem; font-variant-numeric: tabular-nums; }
.oc-sdk-progress-track { height: ${len(6)}; overflow: hidden; }
.oc-sdk-progress-fill { height: 100%; transform-origin: left; transition: transform 200ms ease-out; }
.oc-sdk-progress-value { display: inline-flex; align-items: center; gap: ${len(2)}; }
.oc-sdk-progress[data-done="true"] .oc-sdk-progress-value { font-weight: 600; }

.oc-sdk-menu { position: relative; display: inline-flex; }

.oc-sdk-text { white-space: pre-wrap; overflow-wrap: anywhere; }
.oc-sdk-text img { display: block; max-width: 100%; margin: ${len(8)} 0; }

/* Under a finger the controls reach the app's touch sizes: rows and options 44px like its sheets, every other
   control at least 36px. Inputs keep 16px text, below which iOS zooms the page on focus. */
@media (pointer: coarse) {
  .oc-sdk-btn, .oc-sdk-input { height: ${len(40)}; }
  .oc-sdk-btn[data-size="sm"], .oc-sdk-btn[data-size="xs"], .oc-sdk-trigger, .oc-sdk-tab, .oc-sdk-popup-search .oc-sdk-input { height: ${len(36)}; }
  .oc-sdk-input, .oc-sdk-popup-search .oc-sdk-input { font-size: max(16px, 0.875rem); }
  .oc-sdk-search-clear { width: ${len(36)}; height: ${len(36)}; right: 0; }
  .oc-sdk-row, .oc-sdk-option { min-height: ${len(44)}; }
  .oc-sdk-check { min-height: ${len(36)}; padding: ${len(8)} 0; }
}
`;
  var GUEST_UI_LOOK_CSS = `${THEME_VARS}
.oc-sdk { color: ${fg}; font-family: ${font}; }
.oc-sdk :focus-visible, .oc-sdk:focus-visible { outline: none; }
.oc-sdk :where(button, a[href], [role="button"], [role="tab"], [role="option"]):focus-visible, button.oc-sdk:focus-visible { ${focusFill} }
.oc-sdk-mono { font-family: ${mono}; }
.oc-sdk-muted { color: ${muted}; }
${tone("success")}${tone("warning")}${tone("error")}${tone("info")}
.oc-sdk[data-tone="primary"], .oc-sdk [data-tone="primary"] { --oc-sdk-tone: ${primary}; --oc-sdk-tone-text: ${primaryText}; }

.oc-sdk-btn { border-radius: ${controlRadius}; transition: background 150ms ease-out, color 150ms ease-out; }
.oc-sdk-btn[data-size="xs"] { border-radius: ${smallRadius}; }
.oc-sdk-btn[data-variant="default"] { color: ${primaryText}; background: ${mix(primary, 10, bg)}; border-color: ${mix(primary, 12)}; ${litButton} }
.oc-sdk-btn[data-variant="default"]:hover { background: ${mix(primary, 16, bg)}; }
.oc-sdk-btn[data-variant="default"]:active { background: ${mix(primary, 22, bg)}; box-shadow: none; }
.oc-sdk-btn[data-variant="secondary"] { background: ${secondary}; color: var(--oc-fg); }
.oc-sdk-btn[data-variant="secondary"]:hover { background-image: linear-gradient(${hover}, ${hover}); }
.oc-sdk-btn[data-variant="secondary"]:active { background-image: linear-gradient(${active}, ${active}); }
.oc-sdk-btn[data-variant="outline"] { background: var(--oc-sdk-raised-bg); color: ${elevatedFg}; ${raised} }
.oc-sdk-btn[data-variant="outline"]:hover { background-image: linear-gradient(${hover}, ${hover}); }
.oc-sdk-btn[data-variant="outline"]:active { background-image: linear-gradient(${active}, ${active}); box-shadow: none; }
.oc-sdk-btn[data-variant="ghost"] { background: transparent; }
.oc-sdk-btn[data-variant="ghost"]:hover { background: ${hover}; }
.oc-sdk-btn[data-variant="ghost"]:active { background: ${active}; }
.oc-sdk-btn[data-variant="destructive"] { --oc-sdk-tone: ${v("status-error", "red")}; color: ${errorText}; background: ${mix("var(--oc-sdk-tone)", 7, bg)}; border-color: ${mix("var(--oc-sdk-tone)", 12)}; ${litButton} }
.oc-sdk-btn[data-variant="destructive"]:hover { background: ${mix("var(--oc-sdk-tone)", 9, bg)}; }
.oc-sdk-btn[data-variant="destructive"]:active { background: ${mix("var(--oc-sdk-tone)", 11, bg)}; box-shadow: none; }

.oc-sdk-field-note { color: ${muted}; }
.oc-sdk-field[data-invalid="true"] .oc-sdk-field-note { color: ${errorText}; }
.oc-sdk-input { border-radius: ${controlRadius}; background: var(--oc-sdk-field-bg); color: ${elevatedFg}; ${field("var(--oc-sdk-edge)")} transition: background 150ms ease-out; }
.oc-sdk-input::placeholder { color: ${muted}; }
.oc-sdk-input:hover:not(:focus) { background-image: linear-gradient(${hover}, ${hover}); }
.oc-sdk-input:focus, .oc-sdk-input:focus-visible { ${field(mix(fg, 26), "1px")} }
.oc-sdk-field[data-invalid="true"] .oc-sdk-input, .oc-sdk-field[data-invalid="true"] .oc-sdk-input:focus { ${field(v("status-error", "red"), "1px")} }
.oc-sdk-input[data-mono="true"] { font-family: ${mono}; }

.oc-sdk-search-icon { color: ${muted}; }
.oc-sdk-search[data-active="true"] .oc-sdk-search-icon { color: ${primary}; }
.oc-sdk-search-clear { border-radius: ${smallRadius}; color: ${muted}; }
.oc-sdk-search-clear:hover { background: ${hover}; color: ${fg}; }

.oc-sdk-trigger { border-radius: ${controlRadius}; background: var(--oc-sdk-raised-bg); color: ${elevatedFg}; ${raised} transition: background 150ms ease-out; }
.oc-sdk-trigger:hover { background-image: linear-gradient(${hover}, ${hover}); }
.oc-sdk-trigger[aria-expanded="true"] { background-image: linear-gradient(${active}, ${active}); }
.oc-sdk-trigger-value[data-empty="true"] { color: ${muted}; }
.oc-sdk-trigger-chevron { color: ${muted}; }
/* The app's floating level: the glass edge (a hairline ring and a lit top line, dark outside and light inside in dark themes) over soft shadows. The outer ring is the border, over the page like the app's. */
.oc-sdk-popup { --surface-foreground: ${elevatedFg}; border-color: var(--oc-sdk-float-edge); border-radius: 12px; background: ${elevated}; background-clip: padding-box; color: ${elevatedFg}; box-shadow: var(--oc-sdk-float); }
.oc-sdk-option { border-radius: 8px; }
.oc-sdk-option[data-active="true"] { background: ${hover}; }
/* A selected option shows a check mark in the text colour, like the app's own pickers. Options without the mark come
   from bundles built before it existed and keep the selection fill as their only sign of the choice. */
.oc-sdk-option[aria-selected="true"]:not([data-mark]) { background: ${selection}; color: ${selectionFg}; }
.oc-sdk-option-check { color: ${fg}; }
.oc-sdk-option[data-destructive="true"] { color: ${errorText}; }
.oc-sdk-option[data-destructive="true"][data-active="true"] { background: ${mix(v("status-error", "red"), 10)}; }
.oc-sdk-option-hint { color: ${muted}; }
.oc-sdk-popup-empty { color: ${muted}; }

/* Checked stays neutral: the mark carries the state, and the primary colour stays with primary actions. */
.oc-sdk-check-box { border-color: ${border}; border-radius: 4px; color: ${fg}; transition: border-color 150ms ease-out; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-box { border-color: ${mix(fg, 60, border)}; }
.oc-sdk-check-thumb { border-radius: 9999px; background: ${border}; transition: background 150ms ease-out; }
.oc-sdk-check-thumb::after { border-radius: 9999px; background: ${bg}; transition: transform 150ms ease-out; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-thumb { background: ${primary}; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-thumb::after { transform: translateX(var(--oc-sdk-thumb-travel, 16px)); }
.oc-sdk-check:focus-visible { box-shadow: none; }
.oc-sdk-check:focus-visible .oc-sdk-check-box, .oc-sdk-check:focus-visible .oc-sdk-check-thumb { ${focusFill} }
.oc-sdk-check-desc { color: ${muted}; }

.oc-sdk-tabs { border-radius: 10px; }
.oc-sdk-tabs[data-track="true"] { background: ${mix(fg, 4)}; box-shadow: inset 0 1px 2px 0 rgb(0 0 0 / 0.16); }
.oc-sdk-tab { border-radius: 8px; color: ${muted}; transition: color 150ms ease-out, background 150ms ease-out; }
.oc-sdk-tab:hover { color: ${fg}; }
.oc-sdk-tab[aria-selected="true"] { color: ${selectionFg}; background: ${selection}; border-color: ${border}; }
.oc-sdk-tabs[data-track="true"] .oc-sdk-tab[aria-selected="true"] { color: ${elevatedFg}; background: var(--oc-sdk-raised-bg); ${raised} }
.oc-sdk-tab-count { color: ${muted}; }

/* The app's neutral badge: a step of the text colour, the same in every theme. */
.oc-sdk-badge { border-radius: 9999px; background: ${mix(fg, 6)}; color: ${muted}; }
.oc-sdk-badge[data-tone] { color: var(--oc-sdk-tone-text, var(--oc-sdk-tone)); background: ${mix("var(--oc-sdk-tone)", 15)}; }

.oc-sdk-row { border-radius: 6px; transition: background 120ms ease-out; }
.oc-sdk-row:hover, .oc-sdk-row[data-active="true"] { background: ${hover}; }
.oc-sdk-row[aria-selected="true"] { background: ${selection}; color: ${selectionFg}; }
.oc-sdk-row-lead { font-family: ${mono}; color: ${muted}; }
.oc-sdk-row-sub { color: ${muted}; }
.oc-sdk-row-meta { color: ${muted}; }
.oc-sdk-row[aria-selected="true"] .oc-sdk-row-lead, .oc-sdk-row[aria-selected="true"] .oc-sdk-row-sub, .oc-sdk-row[aria-selected="true"] .oc-sdk-row-meta { color: inherit; opacity: .75; }
.oc-sdk-list-empty { color: ${muted}; }

.oc-sdk-empty-body { color: ${muted}; }

.oc-sdk-spinner { color: ${muted}; }
.oc-sdk-spinner-ring { border-color: ${border}; border-top-color: ${primary}; border-radius: 9999px; }

/* Set apart by its tint alone, like the app's banners. */
.oc-sdk-banner { border-color: transparent; border-radius: 8px; background: ${mix("var(--oc-sdk-tone)", 10)}; }
.oc-sdk-banner-title { color: var(--oc-sdk-tone-text, var(--oc-sdk-tone)); }
.oc-sdk-banner-body { color: ${muted}; }

.oc-sdk-separator { color: ${muted}; }
.oc-sdk-separator::before, .oc-sdk-separator::after { background: ${mix(border, 40)}; }

.oc-sdk-progress-label { color: ${muted}; }
/* The app's progress: a groove a step of the text colour, green once done. Older bundles mark done only through aria-valuenow. */
.oc-sdk-progress-track { border-radius: 9999px; background: ${mix(fg, 6)}; }
.oc-sdk-progress-fill { border-radius: 9999px; background: var(--oc-sdk-tone, ${primary}); }
.oc-sdk-progress-track[aria-valuenow="100"] > .oc-sdk-progress-fill:not([data-tone]) { background: ${v("status-success", "currentColor")}; }
.oc-sdk-progress[data-done="true"] .oc-sdk-progress-value { color: ${v("success-text", "inherit")}; }

.oc-sdk-text a { color: ${primaryText}; text-decoration: underline; text-underline-offset: 2px; }
.oc-sdk-text img { border-radius: 8px; border: 1px solid ${mix(border, 60)}; }
`;
  var UI_CSS = `
${GUEST_SCROLLBAR_CSS}
${UI_SIZE_CSS}
${GUEST_UI_LOOK_CSS}`;

  // node_modules/.pnpm/marked@18.4.1/node_modules/marked/lib/marked.esm.js
  function X() {
    return { async: false, breaks: false, extensions: null, gfm: true, hooks: null, pedantic: false, renderer: null, silent: false, tokenizer: null, walkTokens: null };
  }
  var $ = X();
  function Oe(l3) {
    $ = l3;
  }
  var W = { exec: () => null };
  function Q(l3) {
    let e = [];
    return (t) => {
      let n = Math.max(0, Math.min(3, t - 1)), r = e[n];
      return r || (r = l3(n), e[n] = r), r;
    };
  }
  function h(l3, e = "") {
    let t = typeof l3 == "string" ? l3 : l3.source, n = { replace: (r, s) => {
      let i = typeof s == "string" ? s : s.source;
      return i = i.replace(x.caret, "$1"), t = t.replace(r, i), n;
    }, getRegex: () => new RegExp(t, e) };
    return n;
  }
  var Te = ((l3 = "") => {
    try {
      return !!new RegExp("(?<=1)(?<!1)" + l3);
    } catch {
      return false;
    }
  })();
  var Ge = "^ *([^\\n ].*)\\n {0,3}((?:\\| *)?:?-+:? *(?:\\| *:?-+:? *)*(?:\\| *)?)";
  var x = { codeRemoveIndent: /^(?: {0,3}\t| {1,4})/gm, listInterruptsParagraph: /^ {0,3}(?:[*+-]|0{0,8}1[.)])[ \t]+[^ \t\n]/, outputLinkReplace: /\\([\[\]])/g, indentCodeCompensation: /^( {1,3})(?:`{3}|~{3})/, beginningSpace: /^[ \t]{1,3}/, endingHash: /#$/, startingSpaceChar: /^ /, endingSpaceChar: / $/, endingSpaceTabChar: /[ \t]$/, nonSpaceChar: /[^ ]/, newLineCharGlobal: /\n/g, tabCharGlobal: /\t/g, leadingSpaceTab: /^[ \t]+/, multipleSpaceGlobal: /\s+/g, multipleSpaceTabGlobal: /[ \t\r\n]+/g, blankLine: /^[ \t]*$/, doubleBlankLine: /\n[ \t]*\n[ \t]*$/, textIndentedContinuation: /^(?:\n(?: {4}| {0,3}\t)[ \t]*[^ \t\n][^\n]*)+/, blockquoteStart: /^ {0,3}>/, blockquoteSetextReplace: /\n {0,3}((?:=+|-+)[ \t]*)(?=\n|$)/g, blockquoteSetextReplace2: /^ {0,3}>[ \t]?/gm, blockquoteMarkerWhitespace: /^( {0,3}>)(\t[ \t]*)/gm, blockquoteFenceOpen: /^ {0,3}(`{3,}(?=[^`]*$)|~{3,})/, blockquoteFenceClose: /^ {0,3}(`{3,}|~{3,})[ \t]*$/, blockquoteListItemStart: /^ {0,3}(?:[*+-]|\d{1,9}[.)])(?:[ \t]|$)/, nestedBlockMarker: /^ {0,3}(?:(?:[*+-]|\d{1,9}[.)])(?: |$)|> ?)/, listSetextUnderline: /^ {0,3}(?:=+|-+)[ \t]*$/, listReplaceNesting: /^ {1,4}(?=( {4})*[^ ])/g, listIsTask: /^\[[ xX]\][ \t]+\S/, listReplaceTask: /^\[[ xX]\][ \t]+/, listTaskCheckbox: /\[[ xX]\]/, anyLine: /\n.*\n/, hrefBrackets: /^<(.*)>$/, tableHeader: new RegExp(Ge + "(?:\\n|$)"), tableDelimiter: /[:|]/, tableContent: /[^ \t\r\n]/, tableAlignChars: /^\||\| *$/g, tableRowBlankLine: /\n[ \t]*$/, tableAlignRight: /^ *-+: *$/, tableAlignCenter: /^ *:-+: *$/, tableAlignLeft: /^ *:-+ *$/, startATag: /^<a /i, endATag: /^<\/a>/i, startPreScriptTag: /^<(pre|code|kbd|script)(\s|>)/i, endPreScriptTag: /^<\/(pre|code|kbd|script)(\s|>)/i, startAngleBracket: /^</, endAngleBracket: />$/, pedanticHrefTitle: /^([^'"]*[^\s])\s+(['"])(.*)\2/, unicodeAlphaNumeric: /[\p{L}\p{N}]/u, numericCharacterReference: /&#(?:(\d{1,7})|[Xx]([A-Fa-f0-9]{1,6}));/, numericCharacterReferenceOrAmpersand: /&#(?:(\d{1,7})|[Xx]([A-Fa-f0-9]{1,6}));|&(?!(#\d{1,7}|#[Xx][a-fA-F0-9]{1,6}|\w+);)/g, escapeTest: /[&<>"']/, escapeReplace: /[&<>"']/g, escapeTestNoEncode: /[<>"']|&(?!(#\d{1,7}|#[Xx][a-fA-F0-9]{1,6}|\w+);)/, escapeReplaceNoEncode: /[<>"']|&(?!(#\d{1,7}|#[Xx][a-fA-F0-9]{1,6}|\w+);)/g, caret: /(^|[^\[])\^/g, percentDecode: /%25/g, findPipe: /\|/g, splitPipe: / \|/, slashPipe: /\\\|/g, carriageReturn: /\r\n|\r/g, spaceLine: /^ +$/gm, notSpaceStart: /^\S*/, endingNewline: /\n$/, listItemRegex: (l3) => new RegExp(`^( {0,3}${l3})((?:[	 ][^\\n]*)?(?:\\n|$))`), nextBulletRegex: Q((l3) => new RegExp(`^ {0,${l3}}(?:[*+-]|\\d{1,9}[.)])((?:[ 	][^\\n]*)?(?:\\n|$))`)), hrRegex: Q((l3) => new RegExp(`^ {0,${l3}}((?:-[ 	]*){3,}|(?:_[ 	]*){3,}|(?:\\*[ 	]*){3,})(?:\\n+|$)`)), fencesBeginRegex: Q((l3) => new RegExp(`^ {0,${l3}}(?:\`{3,}(?=[^\`\\n]*(?:\\n|$))|~~~)`)), headingBeginRegex: Q((l3) => new RegExp(`^ {0,${l3}}#{1,6}(?:[ \\t\\n]|$)`)), pedanticHeadingBeginRegex: Q((l3) => new RegExp(`^ {0,${l3}}#`)), htmlBeginRegex: Q((l3) => new RegExp(`^ {0,${l3}}(?:</?(?:${ye})(?:[ \\t]+|\\n|$|/?>)|<(?:(?:script|pre|style|textarea)(?:[\\s>]|$)|!--)|<\\?|<![A-Za-z]|<!\\[CDATA\\[)`, "i")), blockquoteBeginRegex: Q((l3) => new RegExp(`^ {0,${l3}}>`)), nestedContainerMarkers: /^(?: {0,3}(?:(?:[*+-]|\d{1,9}[.)])[ \t]+|>[ \t]?))+/, listTextInterrupt: /^(?:[><]|#{1,6}(?:[ \t]|$)|```|~~~|(?:[*+-]|\d{1,9}[.)])(?:[ \t]|$)|(?:=+|-+)[ \t]*$|(?:[-*_][ \t]*){3,}$)|\|/ };
  var ct = /^(?:[ \t]*(?:\n|$))+/;
  var ht = /^((?: {4}| {0,3}\t)[^\n]+(?:\n(?:[ \t]*(?:\n|$))*)?)+/;
  var dt = /^ {0,3}(`{3,}(?=[^`\n]*(?:\n|$))|~{3,})([^\n]*)(?:\n|$)(?:|([\s\S]*?)(?:\n|$))(?: {0,3}(?:(?=`)\1`*|(?=~)\1~*)[ \t]*(?=\n|$)|$)/;
  var ie = /^ {0,3}((?:-[\t ]*){3,}|(?:_[ \t]*){3,}|(?:\*[ \t]*){3,})(?:\n+|$)/;
  var gt = /^ {0,3}(#{1,6})(?=[ \t\n]|$)(.*)(?:\n+|$)/;
  var oe = / {0,3}#{1,6}(?:[ \t\n]|$)/;
  var Pe = / {0,3}(?:[*+-]|\d{1,9}[.)])/;
  var ye = "address|article|aside|base|basefont|blockquote|body|caption|center|col|colgroup|dd|details|dialog|dir|div|dl|dt|fieldset|figcaption|figure|footer|form|frame|frameset|h[1-6]|head|header|hr|html|iframe|legend|li|link|main|menu|menuitem|meta|nav|noframes|ol|optgroup|option|p|param|search|section|summary|table|tbody|td|tfoot|th|thead|title|tr|track|ul";
  var ae = h(" {0,3}(?:</?(?:tag)(?:[ \\t]+|\\n|/?>)|<(?:(?:script|pre|style|textarea)(?:[\\s>]|$)|!--)|<\\?|<![A-Za-z]|<!\\[CDATA\\[)").replace("tag", ye).getRegex();
  var Qe = /^(?!bull |blockCode|fences|blockquote|heading|html|table)((?:.|\n(?![ \t]*\n|bull |fences|blockquote|heading|hr|html|table))+?)\n {0,3}(=+|-+)[ \t]*(?:\n+|$)/;
  var We = (l3) => h(Qe).replace(/bull/g, Pe).replace(/blockCode/g, /(?: {4}| {0,3}\t)/).replace(/fences/g, / {0,3}(?:`{3,}(?=[^`\n]*(?:\n|$))|~{3,})/).replace(/blockquote/g, / {0,3}>/).replace(/heading/g, l3).replace(/hr/g, / {0,3}(?:(?:-[\t ]*){3,}|(?:_[ \t]*){3,}|(?:\*[ \t]*){3,})(?:\n+|$)/).replace(/\|table/g, "").replace(/html/g, ae).getRegex();
  var ve = We(oe);
  var je = h(Qe).replace(/bull/g, Pe).replace(/blockCode/g, /(?: {4}| {0,3}\t)/).replace(/fences/g, / {0,3}(?:`{3,}(?=[^`\n]*(?:\n|$))|~{3,})/).replace(/blockquote/g, / {0,3}>/).replace(/heading/g, oe).replace(/hr/g, / {0,3}(?:(?:-[\t ]*){3,}|(?:_[ \t]*){3,}|(?:\*[ \t]*){3,})(?:\n+|$)/).replace(/table/g, / {0,3}\|?(?:[:\- ]*\|)+[\:\- ]*\n/).replace(/html/g, ae).getRegex();
  var Se = /^([^\n]+(?:\n(?!hr|heading|lheading|blockquote|fences|list|html|table|[ \t]+\n)[^\n]+)*)/;
  var kt = /^[^\n]+/;
  var _e = /(?!\s*\])(?:\\[\s\S]|[^\[\]\\\n]|\n(?![ \t]*\n))+/;
  var ft = h(/^ {0,3}\[(label)\]: *(?:\n[ \t]*)?([^<\s][^\s]*|<(?:\\.|[^\n<>\\])*>)(?:(?: +(?:\n[ \t]*)?| *\n[ \t]*)(title))? *(?:\n+|$)/).replace("label", _e).replace("title", /(?:"(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\\n]|\n(?!\n))*'|\((?:\\[\s\S]|[^()\\])*\))/).getRegex();
  var xt = h(/^(bull)([ \t][^\n]*?)?(?:\n|$)/).replace(/bull/g, Pe).getRegex();
  var Ce = /<!--(?:-?>|[\s\S]*?(?:-->|$))/;
  var mt = h("^ {0,3}(?:<(script|pre|style|textarea)(?:[\\s>]|$)[\\s\\S]*?(?:</\\1>[^\\n]*\\n*|$)|comment[^\\n]*(\\n+|$)|<\\?[\\s\\S]*?(?:\\?>[^\\n]*\\n*|$)|<![A-Z][\\s\\S]*?(?:>[^\\n]*\\n*|$)|<!\\[CDATA\\[[\\s\\S]*?(?:\\]\\]>[^\\n]*\\n*|$)|</?(tag)(?:[ \\t]+|\\n|/?>|$)[\\s\\S]*?(?:(?:\\n[ 	]*)+\\n|$)|<(?!(?:script|pre|style|textarea)(?![a-z0-9-]))([a-z][a-z0-9-]*)(?:attribute)*?[ \\t]*/?>(?=[ \\t]*(?:\\n|$))[\\s\\S]*?(?:(?:\\n[ 	]*)+\\n|$)|</[a-z][a-z0-9-]*\\s*>(?=[ \\t]*(?:\\n|$))[\\s\\S]*?(?:(?:\\n[ 	]*)+\\n|$))", "i").replace("comment", Ce).replace("tag", ye).replace("attribute", /[ \t]+[a-zA-Z:_][\w.:-]*(?:[ \t]*=[ \t]*"[^"\n]*"|[ \t]*=[ \t]*'[^'\n]*'|[ \t]*=[ \t]*[^\s"'=<>`]+)?/).getRegex();
  var $e = (l3, e = oe) => h(Se).replace("hr", ie).replace("heading", e).replace("|lheading", "").replace("|table", "").replace("blockquote", " {0,3}>").replace("fences", " {0,3}(?:`{3,}(?=[^`\\n]*(?:\\n|$))|~~~)[^\\n]*(?:\\n|$)").replace("list", l3).replace("html", ae).getRegex();
  var bt = $e(x.listInterruptsParagraph);
  var Ue = / {0,3}(?:[*+-]|\d{1,9}[.)])(?:[ \t]|\n|$)/;
  var Rt = $e(Ue);
  var Ze = / {0,3}> ?(?:(?!blank)(paragraph)|[^\n]*)(?:\n|$)/;
  var Ke = (l3) => h(/^(first)(?:next)*/).replace("first", h(Ze).replace("blank", /[ \t]*(?:\n|$)| {4}/).getRegex()).replace("next", h(Ze).replace("blank", /[ \t]*(?:\n|$)/).getRegex()).replace(/paragraph/g, l3).getRegex();
  var Ot = Ke(Rt);
  var Ie = { blockquote: Ot, code: ht, def: ft, fences: dt, heading: gt, hr: ie, html: mt, lheading: ve, lheadingAfterDef: h(ve).replace("(?: {4}| {0,3}\\t)|", "").getRegex(), list: xt, newline: ct, paragraph: bt, table: W, text: kt };
  var Tt = h(Ge + "(?:\\n((?:(?! *\\n|hr|heading|blockquote|code|fences|list|html).*(?:\\n|$))*)\\n*|$)").replace("hr", ie).replace("heading", oe).replace("blockquote", " {0,3}>").replace("code", "(?: {4}| {0,3}	)[^\\n]").replace("fences", " {0,3}(?:`{3,}(?=[^`\\n]*(?:\\n|$))|~~~)[^\\n]*(?:\\n|$)").replace("list", " {0,3}(?:[*+-]|0{0,8}1[.)])[ \\t]").replace("html", ae).getRegex();
  var wt = { ...Ie, lheading: je, lheadingAfterDef: h(je).replace("(?: {4}| {0,3}\\t)|", "").getRegex(), table: Tt, paragraph: h(Se).replace("hr", ie).replace("heading", oe).replace("|lheading", "").replace("table", x.tableHeader).replace("blockquote", " {0,3}>").replace("fences", " {0,3}(?:`{3,}(?=[^`\\n]*(?:\\n|$))|~~~)[^\\n]*(?:\\n|$)").replace("list", x.listInterruptsParagraph).replace("html", ae).getRegex() };
  var Xe = / {0,3}#{1,6}(?:\s|$)/;
  var Pt = We(Xe);
  var yt = { ...Ie, blockquote: Ke($e(Ue, Xe)), html: h(`^ *(?:comment(?: *\\n|\\s*$)|<(tag)[\\s\\S]+?</\\1>(?: *\\n{2,}|\\s*$)|<tag(?:"[^"]*"|'[^']*'|\\s[^'"/>\\s]*)*?/?>(?: *\\n{2,}|\\s*$))`).replace("comment", Ce).replace(/tag/g, "(?!(?:a|em|strong|small|s|cite|q|dfn|abbr|data|time|code|var|samp|kbd|sub|sup|i|b|u|mark|ruby|rt|rp|bdi|bdo|span|br|wbr|ins|del|img)\\b)\\w+(?!:|[^\\w\\s@]*@)\\b").getRegex(), def: /^ *\[([^\]]+)\]: *<?([^\s>]+)>?(?: +(["(][^\n]+[")]))? *(?:\n+|$)/, heading: /^(#{1,6})(.*)(?:\n+|$)/, fences: W, lheading: /^(.+?)\n {0,3}(=+|-+) *(?:\n+|$)/, paragraph: h(Se).replace("hr", ie).replace("heading", ` *#{1,6} *[^
]`).replace("|table", "").replace("blockquote", " {0,3}>").replace("|fences", "").replace("|list", "").replace("|html", "").replace("|tag", "").replace("lheading", Pt).getRegex() };
  var St = /^\\([!"#$%&'()*+,\-./:;<=>?@\[\]\\^_`{|}~])/;
  var _t = /^(`+)([^`]|[^`][\s\S]*?[^`])\1(?!`)/;
  var Ve = /^( {2,}|\\)\n(?!\s*$)[ \t]*/;
  var Ct = /^(`+|[^`])(?:(?= {2,}\n)|[\s\S]*?(?:(?=[\\<!\[`*_]|\b_|$)|[^ ](?= {2,}\n)))/;
  var M = /[\p{P}\p{S}]/u;
  var V = /[\s\p{P}\p{S}]/u;
  var J = /[^\s\p{P}\p{S}]/u;
  var $t = h(/^((?![*_])punctSpace)/, "u").replace(/punctSpace/g, V).getRegex();
  var It = /[\p{Pi}\p{Ps}"']/u;
  var Je = /(?!~)[\p{P}\p{S}]/u;
  var Lt = /(?!~)[\s\p{P}\p{S}]/u;
  var At = /(?:[^\s\p{P}\p{S}]|~)/u;
  var Et = h(/link|precode-code|html/, "g").replace("link", /\[(?:[^\[\]`]|(?<a>`+)[^`]+\k<a>(?!`))*?\]\((?:\\[\s\S]|[^\\\(\)]|\((?:\\[\s\S]|[^\\\(\)])*\))*\)/).replace("precode-", Te ? "(?<!`)()" : "(^^|[^`])").replace("code", /(?<b>`+)[^`]+\k<b>(?!`)/).replace("html", /<(?! )[^<>]*?>/).getRegex();
  var Ye = /^(?:\*+(?:((?!\*)punct)|([^\s*]))?)|^_+(?:((?!_)punct)|([^\s_]))?/;
  var zt = h(Ye, "u").replace(/punct/g, M).getRegex();
  var Mt = h(Ye, "u").replace(/punct/g, Je).getRegex();
  var Bt = /^(?:\*+(?:((?!\*)(?!openQuote)punct)|([^\s*]))?)|^_+(?:((?!_)(?!openQuote)punct)|([^\s_]))?/;
  var Dt = h(Bt, "u").replace(/openQuote/g, It).replace(/punct/g, M).getRegex();
  var et = "^[^_*]*?__[^_*]*?\\*[^_*]*?(?=__)|[^*]+(?=[^*])|(?!\\*)punct(\\*+)(?=[\\s]|$)|notPunctSpace(\\*+)(?!\\*)(?=punctSpace|$)|(?!\\*)punctSpace(\\*+)(?=notPunctSpace)|[\\s](\\*+)(?!\\*)(?=punct)|(?!\\*)punct(\\*+)(?!\\*)(?=punct)|notPunctSpace(\\*+)(?=notPunctSpace)";
  var qt = h(et, "gu").replace(/notPunctSpace/g, J).replace(/punctSpace/g, V).replace(/punct/g, M).getRegex();
  var Ht = h(et, "gu").replace(/\(\?=\[\\s\]\|\$\)/g, "(?=~*(?:[\\s]|$))").replace(/\(\?=punctSpace\|\$\)/g, "(?=~*(?:punctSpace|$))").replace(/\(\?=notPunctSpace\)/g, `(?=~*${J.source})`).replace(/\(\?=punct\)/g, "(?=~*punct)").replace(/notPunctSpace/g, At).replace(/punctSpace/g, Lt).replace(/punct/g, Je).getRegex();
  var vt = "^[^_*]*?__[^_*]*?\\*[^_*]*?(?=__)|[^*]+(?=[^*])|(?!\\*)punct(\\*+)(?=[\\s]|$)|notPunctSpace(\\*+)(?!\\*)(?=punctSpace|$)|(?!\\*)[\\s](\\*+)(?=notPunctSpace)|[\\s](\\*+)(?!\\*)(?=punct)|(?!\\*)punct(\\*+)(?!\\*)(?=punct)|(?:(?!\\*)punct|notPunctSpace)(\\*+)(?!\\*)(?=notPunctSpace)";
  var jt = h(vt, "gu").replace(/notPunctSpace/g, J).replace(/punctSpace/g, V).replace(/punct/g, M).getRegex();
  var Zt = h("^[^_*]*?\\*\\*[^_*]*?_[^_*]*?(?=\\*\\*)|[^_]+(?=[^_])|(?!_)punct(_+)(?=[\\s]|$)|notPunctSpace(_+)(?!_)(?=punctSpace|$)|(?!_)punctSpace(_+)(?=notPunctSpace)|[\\s](_+)(?!_)(?=punct)|(?!_)punct(_+)(?!_)(?=punct)", "gu").replace(/notPunctSpace/g, J).replace(/punctSpace/g, V).replace(/punct/g, M).getRegex();
  var Nt = "^[^_*]*?\\*\\*[^_*]*?_[^_*]*?(?=\\*\\*)|[^_]+(?=[^_])|(?!_)punct(_+)(?=[\\s]|$)|notPunctSpace(_+)(?!_)(?=punctSpace|$)|(?!_)[\\s](_+)(?=notPunctSpace)|[\\s](_+)(?!_)(?=punct)|(?!_)punct(_+)(?!_)(?=punct)|(?:(?!_)punct|notPunctSpace)(_+)(?!_)(?=notPunctSpace)";
  var Ft = h(Nt, "gu").replace(/notPunctSpace/g, J).replace(/punctSpace/g, V).replace(/punct/g, M).getRegex();
  var Gt = h(/^~~?(?:((?!~)punct)|[^\s~])/, "u").replace(/punct/g, M).getRegex();
  var Qt = "^[^~]+(?=[^~])|(?!~)punct(~~?)(?=[\\s]|$)|notPunctSpace(~~?)(?!~)(?=punctSpace|$)|(?!~)punctSpace(~~?)(?=notPunctSpace)|[\\s](~~?)(?!~)(?=punct)|(?!~)punct(~~?)(?!~)(?=punct)|notPunctSpace(~~?)(?=notPunctSpace)";
  var Wt = h(Qt, "gu").replace(/notPunctSpace/g, J).replace(/punctSpace/g, V).replace(/punct/g, M).getRegex();
  var Ut = h(/\\(punct)/, "gu").replace(/punct/g, M).getRegex();
  var Kt = h(/(`+)(?:[^`]|[^`][\s\S]*?[^`])\1(?!`)|`+|\\(punct)/, "gu").replace(/punct/g, M).getRegex();
  var Xt = h(/^<(scheme:[^ \x00-\x1f<>]*|email)>/).replace("scheme", /[a-zA-Z][a-zA-Z0-9+.-]{1,31}/).replace("email", /[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+(@)[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+(?![-_])/).getRegex();
  var Vt = h(Ce).replace("(?:-->|$)", "-->").getRegex();
  var Jt = h("^comment|^</[a-zA-Z][a-zA-Z0-9-]*\\s*>|^<[a-zA-Z][a-zA-Z0-9-]*(?:attribute)*?\\s*/?>|^<\\?[\\s\\S]*?\\?>|^<![a-zA-Z]+\\s[\\s\\S]*?>|^<!\\[CDATA\\[[\\s\\S]*?\\]\\]>").replace("comment", Vt).replace("attribute", /\s+[a-zA-Z:_][\w.:-]*(?:\s*=\s*"[^"]*"|\s*=\s*'[^']*'|\s*=\s*[^\s"'=<>`]+)?/).getRegex();
  var tt = /\[(?:\\[\s\S]|[^\[\]\\])*\]/;
  var de = h(/(?:\[(?:brackets|\\[\s\S]|[^\[\]\\])*\]|\\[\s\S]|`+(?!`)[^`]*?`+(?!`)|``+(?=\])|[^\[\]\\`])*?/).replace("brackets", tt).getRegex();
  var ge = /\\[^ \t\n\x00-\x1f]|\\(?=[ \t\n])|[^ \t\n\x00-\x1f\\()]/;
  var Yt = h(/\((?:char)*\)/).replace("char", ge).getRegex();
  var en = h(/\((?:char|p1)*\)/).replace("char", ge).replace("p1", Yt).getRegex();
  var tn = h(/\((?:char|p2)*\)/).replace("char", ge).replace("p2", en).getRegex();
  var nn = h(/(?!<)(?:char|p3)+/).replace("char", ge).replace("p3", tn).getRegex();
  var rn = h(/^!?\[(label)\]\([ \t\n]*(href)(?:(?:[ \t]+(?:\n[ \t]*)?|\n[ \t]*)(title))?[ \t\n]*\)/).replace("label", de).replace("href", h(/<(?:\\.|[^\n<>\\])*>|bareHref|(?=\))/).replace("bareHref", nn).getRegex()).replace("title", /"(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*'|\((?:\\[\s\S]|[^()\\])*\)/).getRegex();
  var sn = h(/^!?\[(label)\]\[(ref)\]/).replace("label", de).replace("ref", _e).getRegex();
  var on = h(/^!?\[(ref)\](?:\[\])?/).replace("ref", _e).getRegex();
  var Ne = /(?!\s*\])(?:\\[\s\S]|[^\[\]\\]){1,999}/;
  var an = h(/(?:[^\[\]\\`]*(?:\[(?:brackets|\\[\s\S]|[^\[\]\\])*\]|\\[\s\S]|`+(?!`)[^`]*?`+(?!`)|``+(?=\]))){0,999}?[^\[\]\\`]*?/).replace("brackets", tt).getRegex();
  var ln = h("reflink|nolink(?!\\()", "g").replace("reflink", h(/^!?\[(label)\]\[(ref)\]/).replace("label", an).replace("ref", Ne).getRegex()).replace("nolink", h(/^!?\[(ref)\](?:\[\])?/).replace("ref", Ne).getRegex()).getRegex();
  var Fe = /[hH][tT][tT][pP][sS]?|[fF][tT][pP]/;
  var un = /[A-Za-z0-9._+-]+@[a-zA-Z0-9-_]+(?:\.[a-zA-Z0-9-_]*[a-zA-Z0-9])+(?![\w-])/;
  var pn = h(/(?:mailto:email|xmpp:email(?:\/[A-Za-z0-9@.]+)?)/).replace(/email/g, un).getRegex();
  var Le = { _backpedal: W, anyPunctuation: Ut, anyPunctuationOutsideCode: Kt, autolink: Xt, blockSkip: Et, br: Ve, code: _t, del: W, delLDelim: W, delRDelim: W, emStrongLDelim: zt, emStrongRDelimAst: qt, emStrongRDelimUnd: Zt, escape: St, link: rn, nolink: on, punctuation: $t, reflink: sn, reflinkSearch: ln, tag: Jt, text: Ct, url: W };
  var cn = { ...Le, emStrongLDelim: Dt, emStrongRDelimAst: jt, emStrongRDelimUnd: Ft, link: h(/^!?\[(label)\]\((.*?)\)/).replace("label", de).getRegex(), reflink: h(/^!?\[(label)\]\s*\[([^\]]*)\]/).replace("label", de).getRegex() };
  var we = { ...Le, emStrongRDelimAst: Ht, emStrongLDelim: Mt, delLDelim: Gt, delRDelim: Wt, url: h(/^emailProtocol|^((?:protocol):\/\/|www\.)(?:[a-zA-Z0-9\-]+\.?)+[^\s<]*|^email/).replace("emailProtocol", pn).replace("protocol", Fe).replace("email", /[A-Za-z0-9._+-]+(@)[a-zA-Z0-9-_]+(?:\.[a-zA-Z0-9-_]*[a-zA-Z0-9])+(?![\w-])/).getRegex(), _backpedal: /(?:[^?!.,:;*_'"~()&]+|\([^)]*\)|&(?![a-zA-Z0-9]+;$)|[?!.,:;*_'"~)]+(?!$))+/, del: /^(~~?)(?=[^\s~])((?:\\[\s\S]|[^\\])*?(?:\\[\s\S]|[^\s~\\]))\1(?=[^~]|$)/, text: h(/^(?:[A-Za-z0-9.+-]+(?=@)|[^a-zA-Z0-9](?=emailProtocol)|(`+|~+|[^`~])(?:(?=[`~])|(?= {2,}\n)|(?=[a-zA-Z0-9.!#$%&'*+\/=?_`{\|}~-]+@)|[\s\S]*?(?:(?=[\\<!\[`*~_]|\b_|protocolStart(?:protocol):\/\/|wwwStart|$)|[^ ](?= {2,}\n)|[^a-zA-Z0-9](?=emailProtocol)|[^a-zA-Z0-9.!#$%&'*+\/=?_`{\|}~-](?=[a-zA-Z0-9.!#$%&'*+\/=?_`{\|}~-]+@))))/).replace("protocolStart", Te ? "(?<![a-zA-Z])" : "").replace("protocol", Fe).replace(/emailProtocol/g, /(?:mailto|xmpp):/).replace("wwwStart", Te ? "(?<![^\\s*_~(])www\\." : "www\\.").getRegex() };
  var hn = { ...we, br: h(Ve).replace("{2,}", "*").getRegex(), text: h(we.text).replace("\\b_", "\\b_| {2,}\\n").replace(/\{2,\}/g, "*").getRegex() };
  var le = { normal: Ie, gfm: wt, pedantic: yt };
  var Y = { normal: Le, gfm: we, breaks: hn, pedantic: cn };
  var dn = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  var nt = (l3) => dn[l3];
  function P(l3, e) {
    if (e) {
      if (x.escapeTest.test(l3)) return l3.replace(x.escapeReplace, nt);
    } else if (x.escapeTestNoEncode.test(l3)) return l3.replace(x.escapeReplaceNoEncode, nt);
    return l3;
  }
  function st(l3) {
    return x.numericCharacterReference.test(l3) ? l3.replace(x.numericCharacterReferenceOrAmpersand, (e, t, n) => {
      if (t === void 0 && n === void 0) return "&amp;";
      let r = t === void 0 ? Number.parseInt(n, 16) : Number.parseInt(t, 10);
      return r === 0 || r > 1114111 || r >= 55296 && r <= 57343 ? "\uFFFD" : r === 38 ? "&amp;" : String.fromCodePoint(r);
    }) : l3;
  }
  function Ae(l3) {
    try {
      l3 = encodeURI(l3).replace(x.percentDecode, "%");
    } catch {
      return null;
    }
    return l3;
  }
  function ke(l3, e) {
    let t = l3.replace(x.findPipe, (s, i, o) => {
      let a = false, p = i;
      for (; --p >= 0 && o[p] === "\\"; ) a = !a;
      return a ? "|" : " |";
    }), n = t.split(x.splitPipe), r = 0;
    if (x.tableContent.test(n[0]) || n.shift(), n.length > 0 && !x.tableContent.test(n[n.length - 1]) && n.pop(), e) if (n.length > e) n.splice(e);
    else for (; n.length < e; ) n.push("");
    for (; r < n.length; r++) {
      let s = n[r], i = s.search(x.tableContent);
      if (i === -1) {
        n[r] = "";
        continue;
      }
      let o = s.length;
      for (; !x.tableContent.test(s[o - 1]); ) o--;
      n[r] = s.slice(i, o).replace(x.slashPipe, "|");
    }
    return n;
  }
  function B(l3, e, t) {
    let n = l3.length;
    if (n === 0) return "";
    let r = 0;
    for (; r < n; ) {
      let s = l3.charAt(n - r - 1);
      if (s === e && !t) r++;
      else if (s !== e && t) r++;
      else break;
    }
    return l3.slice(0, n - r);
  }
  function Ee(l3) {
    let e = l3.split(`
`), t = e.length - 1;
    for (; t >= 0 && x.blankLine.test(e[t]); ) t--;
    return e.length - t <= 2 ? l3 : e.slice(0, t + 1).join(`
`);
  }
  function te(l3, e = false) {
    let t = e ? x.multipleSpaceGlobal : x.multipleSpaceTabGlobal;
    return l3.trim().replace(t, " ").toLowerCase().toUpperCase().toLowerCase();
  }
  function ze(l3, e) {
    if (l3.indexOf(e[0]) === -1 && l3.indexOf(e[1]) === -1) return -1;
    let t = 0;
    for (let n = 0; n < l3.length; n++) if (l3[n] === "\\") n++;
    else if (l3[n] === e[0]) t++;
    else if (l3[n] === e[1] && (t--, t < 0)) return n;
    return t > 0 ? -2 : -1;
  }
  var ee = /* @__PURE__ */ new WeakMap();
  function Me(l3) {
    let e = { "*": -1, _: -1 }, t = -1, n = l3.length;
    for (let r = 0; r < n; r++) {
      let s = l3[r];
      if (s !== "*" && s !== "_" && s !== "~") continue;
      let i = r === 0 ? `
` : l3[r - 1], o = r + 1;
      for (; o < n && l3[o] === s; ) o++;
      i !== " " && i !== "	" && i !== `
` && i !== "\r" && i !== "\f" && (s === "~" ? t = r : e[s] = r), r = o - 1;
    }
    return { maskedSrc: l3, lastPossibleEmStrongCloserIndex: e, lastPossibleDelCloserIndex: t };
  }
  function it(l3, e) {
    let t = Me(e), n = ee.get(l3);
    n ? n.push(t) : ee.set(l3, [t]);
  }
  function ot(l3) {
    let e = ee.get(l3);
    e && (e.pop(), e.length === 0 && ee.delete(l3));
  }
  function fe(l3, e, t) {
    let n = ee.get(l3)?.at(-1);
    return n && n.maskedSrc === e ? n.lastPossibleEmStrongCloserIndex[t] : Me(e).lastPossibleEmStrongCloserIndex[t];
  }
  function xe(l3, e) {
    let t = ee.get(l3)?.at(-1);
    return t && t.maskedSrc === e ? t.lastPossibleDelCloserIndex : Me(e).lastPossibleDelCloserIndex;
  }
  function ne(l3, e = 0) {
    let t = e, n = "";
    for (let r of l3) if (r === "	") {
      let s = 4 - t % 4;
      n += " ".repeat(s), t += s;
    } else n += r, t++;
    return n;
  }
  function at(l3) {
    let e, t = false;
    return l3.map((n) => {
      if (t) return n;
      let { depth: r, expanded: s, keptIndent: i, content: o } = gn(n, e?.depth ?? 1 / 0);
      if (e?.depth !== r && (e = void 0), e) {
        let p = x.blockquoteFenceClose.exec(o)?.[1];
        return !p || p[0] !== e.marker[0] || p.length < e.marker.length ? i : (e = void 0, s);
      }
      if (t = x.blockquoteListItemStart.test(o), t) return n;
      let a = x.blockquoteFenceOpen.exec(o)?.[1];
      return a && (e = { marker: a, depth: r }), s;
    }).join(`
`);
  }
  function gn(l3, e) {
    let t = 0, n = 0, r = 0, s = 0, i = "";
    for (; r < e; ) {
      let u = t, d = n;
      for (; l3[u] === " " || l3[u] === "	"; ) d += rt(l3[u], d), u++;
      if (l3[u] !== ">" || d - s > 3) break;
      i += " ".repeat(d - n) + ">", r++, t = u + 1, n = d + 1, s = l3[t] === " " || l3[t] === "	" ? n + 1 : n;
    }
    if (r === 0) return { depth: r, expanded: l3, keptIndent: l3, content: l3 };
    let o = "", a = "";
    for (; (l3[t] === " " || l3[t] === "	") && n < s + 4; ) {
      let u = rt(l3[t], n);
      o += " ".repeat(u), a += n < s && u > 1 ? " ".repeat(u) : l3[t], n += u, t++;
    }
    let p = l3.slice(t);
    return { depth: r, expanded: i + o + p, keptIndent: i + a + p, content: " ".repeat(Math.max(0, n - s)) + p };
  }
  function rt(l3, e) {
    return l3 === "	" ? 4 - e % 4 : 1;
  }
  function kn(l3, e) {
    let t = "";
    for (let n = 0; n < l3.length; n++) {
      if (l3[n] === "`") {
        let r = e.inline.code.exec(l3.slice(n));
        if (r) {
          t += r[0], n += r[0].length - 1;
          continue;
        }
      }
      if (l3[n] === "\\" && (l3[n + 1] === "[" || l3[n + 1] === "]")) {
        t += l3[n + 1], n++;
        continue;
      }
      t += l3[n];
    }
    return t;
  }
  function lt(l3, e, t, n, r) {
    let s = e.href, i = e.title || null, o = kn(l3[1], r), a = l3[0].charAt(0) === "!", p = n.state.inLink, u = n.state.linkEmitted, d = n.state.inRawBlock;
    n.state.inLink = true, n.state.linkEmitted = false;
    let k = n.inlineTokens(o), g = n.state.linkEmitted;
    if (n.state.linkEmitted = u, n.state.inLink = p, !a) {
      if (g) {
        n.state.inRawBlock = d;
        return;
      }
      n.state.linkEmitted = true;
    }
    return { type: a ? "image" : "link", raw: t, href: s, title: i, text: o, tokens: k };
  }
  function fn(l3, e, t, n) {
    let r = l3.match(t.other.indentCodeCompensation);
    if (r === null) return e;
    let s = r[1].length;
    return e.split(`
`).map((i) => {
      let o = i.match(t.other.beginningSpace);
      if (o === null) return i;
      let [a] = o, p = a.indexOf("	");
      if (p !== -1 && p < s) {
        if (n) return " ".repeat(4 - s) + i.slice(p + 1);
        if (l3[s] === "~") return i;
      }
      return i.slice(Math.min(a.length, s));
    }).join(`
`);
  }
  function ut(l3, e, t) {
    let n = l3, r;
    for (; !e.test(n) && (r = t.other.nestedBlockMarker.exec(n)); ) n = n.slice(r[0].length);
    return n;
  }
  function pt(l3, e, t, n) {
    if (!e.includes("<")) return false;
    for (let r = 0; r < e.length; r++) {
      if (e[r] === "\\") {
        r++;
        continue;
      }
      if (e[r] === "`") {
        let o = n.inline.code.exec(e.slice(r));
        if (o) {
          r += o[0].length - 1;
          continue;
        }
      }
      if (e[r] !== "<") continue;
      let s = l3.slice(t + r), i = n.inline.tag.exec(s) || n.inline.autolink.exec(s);
      if (i) {
        if (i[0].length > e.length - r) return true;
        r += i[0].length - 1;
      }
    }
    return false;
  }
  var I = class {
    options;
    rules;
    lexer;
    constructor(e) {
      this.options = e || $;
    }
    space(e) {
      let t = this.rules.block.newline.exec(e);
      if (t && t[0].length > 0) return { type: "space", raw: t[0] };
    }
    code(e) {
      if (!this.options.pedantic && this.lexer?.state.lastToken?.type === "def") return;
      let t = this.rules.block.code.exec(e);
      if (t) {
        let n = this.options.pedantic ? t[0] : Ee(t[0]), r = n.replace(this.rules.other.codeRemoveIndent, "");
        return { type: "code", raw: n, codeBlockStyle: "indented", text: r };
      }
    }
    fences(e) {
      let t = this.rules.block.fences.exec(e);
      if (t) {
        let n = t[0], r = fn(n, t[3] || "", this.rules, this.lexer.state.top && !this.lexer.state.inBlockquote);
        t[3] !== void 0 && (r === "" || r.endsWith(`
`)) && (r += `
`);
        let s = t[2];
        if (s) {
          let i = 0, o = s.length;
          for (; i < o && (s[i] === " " || s[i] === "	"); ) i++;
          for (; o > i && (s[o - 1] === " " || s[o - 1] === "	"); ) o--;
          s = s.slice(i, o).replace(this.rules.inline.anyPunctuation, "$1");
        }
        return { type: "code", raw: n, lang: s, text: r };
      }
    }
    heading(e) {
      let t = this.rules.block.heading.exec(e);
      if (t) {
        let n = t[2].trim();
        if (this.rules.other.endingHash.test(n)) {
          let r = B(n, "#");
          (this.options.pedantic || !r || this.rules.other.endingSpaceTabChar.test(r)) && (n = r.trim());
        }
        return { type: "heading", raw: B(t[0], `
`), depth: t[1].length, text: n, tokens: this.lexer.inline(n) };
      }
    }
    hr(e) {
      let t = this.rules.block.hr.exec(e);
      if (t) return { type: "hr", raw: B(t[0], `
`) };
    }
    blockquote(e) {
      let t = this.rules.block.blockquote.exec(e);
      if (t) {
        let n = B(t[0], `
`).split(`
`), r = "", s = "", i = [];
        for (; n.length > 0; ) {
          let o = false, a = [], p;
          for (p = 0; p < n.length; p++) if (this.rules.other.blockquoteStart.test(n[p])) a.push(n[p]), o = true;
          else if (!o) a.push(n[p]);
          else break;
          n = n.slice(p);
          let u = a.join(`
`), k = (this.lexer.state.top && !this.lexer.state.inBlockquote && u.includes("	") ? at(a) : u).replace(this.rules.other.blockquoteMarkerWhitespace, (R, _, b) => b.startsWith(" ") ? _ + " " + b.slice(1) : _ + ne(b, _.length)).replace(this.rules.other.blockquoteSetextReplace, `
    $1`).replace(this.rules.other.blockquoteSetextReplace2, "");
          r = r ? `${r}
${u}` : u, s = s ? `${s}
${k}` : k;
          let g = this.lexer.state.top, c = this.lexer.state.inBlockquote, O = this.lexer.state.lastToken;
          if (this.lexer.state.top = true, this.lexer.state.inBlockquote = true, this.lexer.blockTokens(k, i, true), this.lexer.state.top = g, this.lexer.state.inBlockquote = c, n.length === 0) break;
          let m = i.length - 1;
          for (; !this.options.pedantic && m >= 0 && i[m].type === "space"; ) m--;
          let w = i[m], f = i.slice(m + 1).map((R) => R.raw).join("");
          if (w?.type === "code" || w?.type === "heading" || w?.type === "hr" || w?.type === "html" || w?.type === "table") break;
          if (w?.type === "blockquote") {
            let R = w, _ = n.join(`
`), b = R.raw + f + `
` + _.replace(this.rules.other.blockquoteSetextReplace2, "");
            this.lexer.state.inBlockquote = true, this.lexer.state.lastToken = i[m - 1];
            let L = this.blockquote(b);
            this.lexer.state.inBlockquote = c, this.lexer.state.lastToken = O, i.splice(m, i.length - m, L);
            let A = b.substring(L.raw.length).replace(/^\n/, ""), E = A ? A.split(`
`).length : 0, Z = E ? n.slice(0, -E) : n;
            if (Z.length > 0 && (r = `${r}
${Z.join(`
`)}`), s = s.substring(0, s.length - f.length - R.text.length) + L.text, n = n.slice(Z.length), n.length > 0 && this.rules.other.blockquoteStart.test(n[0])) continue;
            break;
          } else if (w?.type === "list") {
            let R = w, _ = R.raw + f + `
` + n.join(`
`);
            this.lexer.state.inBlockquote = true, this.lexer.state.lastToken = i[m - 1];
            let b = this.list(_);
            this.lexer.state.top = g, this.lexer.state.inBlockquote = c, this.lexer.state.lastToken = O, i.splice(m, i.length - m, b);
            let L = R.raw.length + f.length, A = b.raw.length > L ? _.slice(L + 1, b.raw.length).split(`
`).length : 0;
            if (A > 0) {
              let E = n.slice(0, A).join(`
`);
              r = `${r}
${E}`, s = `${s}
${E}`;
            }
            if (n = n.slice(A), n.length > 0 && !this.rules.other.blockquoteStart.test(n[0])) break;
            continue;
          }
        }
        return { type: "blockquote", raw: r, tokens: i, text: s };
      }
    }
    list(e) {
      let t = this.rules.block.list.exec(e);
      if (t) {
        if (!this.options.pedantic && this.lexer.state.lastToken?.type === "text" && !this.rules.other.listInterruptsParagraph.test(e)) return;
        let n = e, r = () => n.length - e.length, s = t[1].trim(), i = s.length > 1, o = { type: "list", raw: "", ordered: i, start: i ? +s.slice(0, -1) : "", loose: false, items: [] };
        s = i ? `\\d{1,9}\\${s.slice(-1)}` : `\\${s}`, this.options.pedantic && (s = i ? s : "[*+-]");
        let a = this.rules.other.listItemRegex(s), p = false;
        for (; e; ) {
          let g = false, c = "";
          if (!(t = a.exec(e)) || this.rules.block.hr.test(e)) break;
          let O = r();
          e = e.substring(t[0].length);
          let m = t[2].split(`
`, 1)[0], w = t[1].length, f = this.options.pedantic ? ne(m, w) : m.replace(this.rules.other.leadingSpaceTab, (A) => ne(A, w)), R = e.split(`
`, 1)[0], _ = !f.trim(), b = 0;
          if (this.options.pedantic ? (b = 2, c = f.trimStart()) : _ ? b = w + 1 : (b = f.search(this.rules.other.nonSpaceChar), b = b > 4 ? 1 : b, c = f.slice(b), f = c, b += w), _ && this.rules.other.blankLine.test(R) && (e = e.substring(R.length + 1), g = true), !g) {
            let A = this.rules.other.nextBulletRegex(b), E = this.rules.other.hrRegex(b), Z = this.rules.other.fencesBeginRegex(b), G = this.options.pedantic ? this.rules.other.pedanticHeadingBeginRegex(b) : this.rules.other.headingBeginRegex(b), re = this.rules.other.htmlBeginRegex(b), pe = this.rules.other.blockquoteBeginRegex(b), ce = false, N = this.options.pedantic ? -2 : -1, De = 0, he = 0;
            for (; e; ) {
              let qe = e.split(`
`, 1)[0], q;
              if (R = qe, this.options.pedantic ? (R = R.replace(this.rules.other.listReplaceNesting, "  "), q = R) : q = R.replace(this.rules.other.leadingSpaceTab, (H) => ne(H)), Z.test(R) || G.test(R) || re.test(R) || pe.test(R) || A.test(R) || E.test(R)) break;
              if (q.search(this.rules.other.nonSpaceChar) >= b || !R.trim()) c += `
` + q.slice(b), ce = false;
              else {
                if (_) break;
                if (N > -2 && he <= c.length) {
                  for (let C of c.slice(he).split(`
`)) {
                    let K = C.search(this.rules.other.nonSpaceChar);
                    if (N >= 0 && K >= 0 && (K >= N + 4 || !this.rules.other.listTextInterrupt.test(C.slice(K)))) continue;
                    N = -1;
                    let v2 = C.includes("	") ? C : ut(C, E, this.rules), se = v2.search(this.rules.other.nonSpaceChar);
                    if (se < 0 || se > 3) continue;
                    let Re = v2.slice(se);
                    if (!this.rules.other.listTextInterrupt.test(Re)) N = C.length - Re.length, De = v2 === C ? N + 4 : 0;
                    else if ("`~<".includes(Re[0])) {
                      N = -2;
                      break;
                    }
                  }
                  he = c.length + 1;
                }
                let H = f;
                if (!this.options.pedantic && !c.includes(`
`) && !f.includes("	") && (H = ut(f, E, this.rules), !H.trim())) break;
                let me = H.replace(this.rules.other.tabCharGlobal, "    ").search(this.rules.other.nonSpaceChar) >= 4;
                if (me && N < 0 || Z.test(H) || G.test(H) || re.test(H) || E.test(H)) break;
                if (!this.options.pedantic && !ce) {
                  let C = f.replace(this.rules.other.nestedContainerMarkers, "");
                  if (this.rules.block.fences.test(C) || this.rules.block.heading.test(C) || this.rules.block.hr.test(C)) break;
                }
                let He = !this.options.pedantic && this.rules.other.listSetextUnderline.test(R) && (me || !R.includes("	") && this.rules.block.lheading.test(`${f}
${R}`)) ? " ".repeat(me ? De : 4) + R.trimStart() : R, be = !this.options.pedantic && !ce && q.startsWith("    ") ? this.rules.block.list.exec(f) : null;
                if (be?.[2]) {
                  let C = be[1].length, K = be[2].replace(this.rules.other.leadingSpaceTab, (se) => ne(se, C)), v2 = K.search(this.rules.other.nonSpaceChar);
                  v2 > 0 && v2 <= 4 && !this.rules.other.nestedBlockMarker.test(K.slice(v2)) && q.search(this.rules.other.nonSpaceChar) >= C + v2 && this.rules.other.listInterruptsParagraph.test(q.slice(C + v2)) && (He = `    ${q}`);
                }
                c += `
` + He, he = c.length + 1, ce = true;
              }
              _ = !R.trim(), e = e.substring(qe.length + 1), f = q.slice(b);
            }
          }
          let L = n.slice(O, r());
          o.loose || (p ? o.loose = true : this.rules.other.doubleBlankLine.test(L) && (p = true)), o.items.push({ type: "list_item", raw: L, task: !!this.options.gfm && this.rules.other.listIsTask.test(c), loose: false, text: c, tokens: [] });
        }
        let u = o.items.at(-1);
        if (u) u.raw = u.raw.trimEnd(), u.text = u.text.trimEnd();
        else return;
        o.raw = n.slice(0, r()).trimEnd();
        let d = [], k = this.lexer.state.top;
        for (let g of o.items) if (this.lexer.state.top = false, d.push(this.lexer.inlineQueue.length), g.tokens = this.lexer.blockTokens(g.text, []), !o.loose) {
          let c = g.tokens.filter((m) => m.type === "space"), O = c.length > 0 && c.some((m) => this.rules.other.anyLine.test(m.raw));
          o.loose = O;
        }
        this.lexer.state.top = k;
        for (let g = 0; g < o.items.length; g++) {
          let c = o.items[g], O = c.tokens[0];
          if (c.task && (O?.type === "text" || O?.type === "paragraph")) {
            c.text = c.text.replace(this.rules.other.listReplaceTask, ""), O.raw = O.raw.replace(this.rules.other.listReplaceTask, ""), O.text = O.text.replace(this.rules.other.listReplaceTask, "");
            let m = this.lexer.inlineQueue;
            for (let f = d[g]; f < m.length; f++) if (m[f].tokens === O.tokens) {
              m[f].src = m[f].src.replace(this.rules.other.listReplaceTask, "");
              break;
            }
            let w = this.rules.other.listTaskCheckbox.exec(c.raw);
            if (w) {
              let f = { type: "checkbox", raw: w[0] + " ", checked: w[0] !== "[ ]" };
              c.checked = f.checked, o.loose ? c.tokens[0] && ["paragraph", "text"].includes(c.tokens[0].type) && "tokens" in c.tokens[0] && c.tokens[0].tokens ? (c.tokens[0].raw = f.raw + c.tokens[0].raw, c.tokens[0].text = f.raw + c.tokens[0].text, c.tokens[0].tokens.unshift(f)) : c.tokens.unshift({ type: "paragraph", raw: f.raw, text: f.raw, tokens: [f] }) : c.tokens.unshift(f);
            }
          } else c.task && (c.task = false);
        }
        if (o.loose) for (let g of o.items) {
          g.loose = true;
          for (let c of g.tokens) c.type === "text" && (c.type = "paragraph");
        }
        return o;
      }
    }
    html(e) {
      let t = this.rules.block.html.exec(e);
      if (t) {
        let n = this.lexer.state.lastToken?.type;
        if (!this.options.pedantic && (n === "paragraph" || n === "text") && !this.rules.other.htmlBeginRegex(4).test(e)) return;
        let r = Ee(t[0]);
        return { type: "html", block: true, raw: r, pre: t[1] === "pre" || t[1] === "script" || t[1] === "style", text: r };
      }
    }
    def(e) {
      let t = this.rules.block.def.exec(e);
      if (t) {
        if (!this.rules.other.startAngleBracket.test(t[2]) && ze(t[2], "()") !== -1) return;
        let n = te(t[1], this.options.pedantic), r = t[2] ? t[2].replace(this.rules.other.hrefBrackets, "$1").replace(this.rules.inline.anyPunctuation, "$1") : "", s = t[3] ? t[3].substring(1, t[3].length - 1).replace(this.rules.inline.anyPunctuation, "$1") : t[3];
        return { type: "def", tag: n, raw: B(t[0], `
`), href: r, title: s };
      }
    }
    table(e) {
      let t, n;
      if (this.options.gfm && !this.options.pedantic) {
        let o = this.rules.other.tableHeader.exec(e);
        if (!o || !this.rules.other.tableDelimiter.test(o[2]) || (t = ke(o[1]), n = o[2].replace(this.rules.other.tableAlignChars, "").split("|"), t.length !== n.length)) return;
      }
      let r = this.rules.block.table.exec(e);
      if (!r || !this.rules.other.tableDelimiter.test(r[2])) return;
      t ??= ke(r[1]), n ??= r[2].replace(this.rules.other.tableAlignChars, "").split("|");
      let s = this.rules.other.tableContent.test(r[3] ?? "") ? r[3].replace(this.rules.other.tableRowBlankLine, "").split(`
`) : [], i = { type: "table", raw: B(r[0], `
`), header: [], align: [], rows: [] };
      if (t.length === n.length) {
        for (let o of n) this.rules.other.tableAlignRight.test(o) ? i.align.push("right") : this.rules.other.tableAlignCenter.test(o) ? i.align.push("center") : this.rules.other.tableAlignLeft.test(o) ? i.align.push("left") : i.align.push(null);
        for (let o = 0; o < t.length; o++) i.header.push({ text: t[o], tokens: this.lexer.inline(t[o]), header: true, align: i.align[o] });
        for (let o of s) i.rows.push(ke(o, i.header.length).map((a, p) => ({ text: a, tokens: this.lexer.inline(a), header: false, align: i.align[p] })));
        return i;
      }
    }
    lheading(e) {
      let n = (!this.options.pedantic && this.lexer?.state.lastToken?.type === "def" ? this.rules.block.lheadingAfterDef : this.rules.block.lheading).exec(e);
      if (n) {
        let r = n[1].trim();
        return { type: "heading", raw: B(n[0], `
`), depth: n[2].charAt(0) === "=" ? 1 : 2, text: r, tokens: this.lexer.inline(r) };
      }
    }
    paragraph(e) {
      let t = this.rules.block.paragraph.exec(e);
      if (t) {
        let n = t[1].charAt(t[1].length - 1) === `
` ? t[1].slice(0, -1) : t[1];
        return { type: "paragraph", raw: t[0], text: n, tokens: this.lexer.inline(n) };
      }
    }
    text(e) {
      let t = this.rules.block.text.exec(e);
      if (t) {
        let n = t[0], r = t[0], s = this.rules.other.textIndentedContinuation.exec(e.slice(n.length));
        return s && (n += s[0], r += s[0].replace(this.rules.other.codeRemoveIndent, "")), { type: "text", raw: n, text: r, tokens: this.lexer.inline(r) };
      }
    }
    escape(e) {
      if (e.charCodeAt(0) !== 92) return;
      let t = this.rules.inline.escape.exec(e);
      if (t) return { type: "escape", raw: t[0], text: t[1] };
    }
    tag(e) {
      if (e.charCodeAt(0) !== 60) return;
      let t = this.rules.inline.tag.exec(e);
      if (t) return !this.lexer.state.inLink && this.rules.other.startATag.test(t[0]) ? this.lexer.state.inLink = true : this.lexer.state.inLink && this.rules.other.endATag.test(t[0]) && (this.lexer.state.inLink = false), !this.lexer.state.inRawBlock && this.rules.other.startPreScriptTag.test(t[0]) ? this.lexer.state.inRawBlock = true : this.lexer.state.inRawBlock && this.rules.other.endPreScriptTag.test(t[0]) && (this.lexer.state.inRawBlock = false), { type: "html", raw: t[0], inLink: this.lexer.state.inLink, inRawBlock: this.lexer.state.inRawBlock, block: false, text: t[0] };
    }
    link(e) {
      if (this.lexer.state.linkParenPossible === false) return;
      let t = e.charCodeAt(0);
      if (t !== 91 && t !== 33) return;
      let n = this.rules.inline.link.exec(e);
      if (n) {
        let r = n[0].charAt(0) === "!" ? 2 : 1;
        if (!this.options.pedantic && pt(e, n[1], r, this.rules)) return;
        let s = n[2].trim();
        if (!this.options.pedantic && this.rules.other.startAngleBracket.test(s)) {
          if (!this.rules.other.endAngleBracket.test(s)) return;
          let p = B(s.slice(0, -1), "\\");
          if ((s.length - p.length) % 2 === 0) return;
        } else {
          let p = ze(n[2], "()");
          if (p === -2) return;
          if (p > -1) {
            let d = (n[0].indexOf("!") === 0 ? 5 : 4) + n[1].length + p;
            n[2] = n[2].substring(0, p), n[0] = n[0].substring(0, d).trim(), n[3] = "";
          }
        }
        let i = B(n[0].slice(0, -1), "\\");
        if ((n[0].length - i.length) % 2 === 0) return;
        let o = n[2], a = "";
        if (this.options.pedantic) {
          let p = this.rules.other.pedanticHrefTitle.exec(o);
          p && (o = p[1], a = p[3]);
        } else a = n[3] ? n[3].slice(1, -1) : "";
        return this.options.pedantic && (o = o.trim()), this.rules.other.startAngleBracket.test(o) && (this.options.pedantic && !this.rules.other.endAngleBracket.test(s) ? o = o.slice(1) : o = o.slice(1, -1)), lt(n, { href: o && o.replace(this.rules.inline.anyPunctuation, "$1"), title: a && a.replace(this.rules.inline.anyPunctuation, "$1") }, n[0], this.lexer, this.rules);
      }
    }
    reflink(e, t) {
      let n = e.charCodeAt(0);
      if (n !== 91 && n !== 33) return;
      let r;
      if ((r = this.rules.inline.reflink.exec(e)) || (r = this.rules.inline.nolink.exec(e))) {
        let s = r[0].charAt(0) === "!" ? 2 : 1;
        if (!this.options.pedantic && pt(e, r[1], s, this.rules)) return;
        let i = t[te(r[2] || r[1], this.options.pedantic)];
        if (!i) {
          let o = r[0].charAt(0);
          return { type: "text", raw: o, text: o };
        }
        return lt(r, i, r[0], this.lexer, this.rules);
      }
    }
    emStrong(e, t, n = "") {
      let r = this.rules.inline.emStrongLDelim.exec(e);
      if (!r || !r[1] && !r[2] && !r[3] && !r[4]) return;
      let s = r[0][0], i = n === s, o = t.length - e.length, a = o;
      for (; !this.options.pedantic && a > 0 && t[a - 1] === s; ) a--;
      let p = [...t.slice(Math.max(0, a - 2), a)].at(-1) ?? "", u = p === "*" || p === "_" || !!this.rules.inline.punctuation.exec(p);
      a < o && (n = p);
      let d = a < o ? u : n === "*" || n === "_" || !!this.rules.inline.punctuation.exec(n);
      if (r[4] && n.match(this.rules.other.unicodeAlphaNumeric)) return;
      let k = r[1] || r[3] || "";
      if (!k || !n || d) {
        let g = [...r[0]].length - 1, c, O, m = g, w = 0, f = o - a + g, R = !this.options.pedantic && !!p.trim() && (!!k || s === "*" && !u);
        if (s !== "*" && s !== "_") return;
        let _ = s === "*" ? this.rules.inline.emStrongRDelimAst : this.rules.inline.emStrongRDelimUnd, b = fe(this, t, s), L = t.length - e.length + g;
        if (b < L) return;
        t = t.slice(-1 * e.length + g);
        let A = b - L;
        for (_.lastIndex = 0; (r = _.exec(t)) !== null && !(r.index > A); ) {
          if (c = r[1] || r[2] || r[3] || r[4] || r[5] || r[6], !c) continue;
          O = [...c].length;
          let E = O > m - g;
          if (r[3] || r[4]) {
            m += O;
            continue;
          } else if ((r[5] || r[6] || R && E) && f % 3 && !((f + O) % 3)) {
            if (i && (r[5] || r[6])) break;
            w += O;
            continue;
          }
          if (m -= O, m > 0) continue;
          O = Math.min(O, O + m + w);
          let Z = [...r[0]][0].length, G = e.slice(0, g + r.index + Z + O);
          if (Math.min(g, O) % 2) {
            let pe = G.slice(1, -1);
            return { type: "em", raw: G, text: pe, tokens: this.lexer.inlineTokens(pe) };
          }
          let re = G.slice(2, -2);
          return { type: "strong", raw: G, text: re, tokens: this.lexer.inlineTokens(re) };
        }
      }
    }
    codespan(e) {
      if (e.charCodeAt(0) !== 96) return;
      let t = this.rules.inline.code.exec(e);
      if (t) {
        let n = t[2].replace(this.rules.other.newLineCharGlobal, " "), r = this.rules.other.nonSpaceChar.test(n), s = this.rules.other.startingSpaceChar.test(n) && this.rules.other.endingSpaceChar.test(n);
        return r && s && (n = n.substring(1, n.length - 1)), { type: "codespan", raw: t[0], text: n };
      }
    }
    br(e) {
      let t = e.charCodeAt(0);
      if (t !== 32 && t !== 92 && t !== 10) return;
      let n = this.rules.inline.br.exec(e);
      if (n) return { type: "br", raw: n[0] };
    }
    del(e, t, n = "") {
      if (e.charCodeAt(0) !== 126) return;
      let r = this.rules.inline.delLDelim.exec(e);
      if (!r) return;
      if (!(r[1] || "") || !n || this.rules.inline.punctuation.exec(n)) {
        let i = [...r[0]].length - 1, o, a, p = i, u = this.rules.inline.delRDelim, d = xe(this, t), k = t.length - e.length + i;
        if (d < k) return;
        t = t.slice(-1 * e.length + i);
        let g = d - k;
        for (u.lastIndex = 0; (r = u.exec(t)) !== null && !(r.index > g); ) {
          if (o = r[1] || r[2] || r[3] || r[4] || r[5] || r[6], !o || (a = [...o].length, a !== i)) continue;
          if (r[3] || r[4]) {
            p += a;
            continue;
          }
          if (p -= a, p > 0) continue;
          a = Math.min(a, a + p);
          let c = [...r[0]][0].length, O = e.slice(0, i + r.index + c + a), m = O.slice(i, -i);
          return { type: "del", raw: O, text: m, tokens: this.lexer.inlineTokens(m) };
        }
      }
    }
    autolink(e) {
      if (e.charCodeAt(0) !== 60) return;
      let t = this.rules.inline.autolink.exec(e);
      if (t) {
        let n, r;
        return t[2] === "@" ? (n = t[1], r = "mailto:" + n) : (n = t[1], r = n), { type: "link", raw: t[0], text: n, href: r, autolink: true, tokens: [{ type: "text", raw: n, text: n }] };
      }
    }
    url(e) {
      let t;
      if (t = this.rules.inline.url.exec(e)) {
        let n, r;
        if (t[2] === "@") n = t[0], r = "mailto:" + n;
        else {
          let s;
          do
            s = t[0], t[0] = this.rules.inline._backpedal.exec(t[0])?.[0] ?? "";
          while (s !== t[0]);
          n = t[0], t[1] === "www." ? r = "http://" + t[0] : r = t[0];
        }
        return { type: "link", raw: t[0], text: n, href: r, autolink: true, tokens: [{ type: "text", raw: n, text: n }] };
      }
    }
    inlineText(e) {
      let t = this.rules.inline.text.exec(e);
      if (t) {
        let n = this.lexer.state.inRawBlock;
        return { type: "text", raw: t[0], text: n ? t[0] : st(t[0]), escaped: n };
      }
    }
  };
  var y = class l {
    tokens;
    options;
    state;
    inlineQueue;
    tokenizer;
    constructor(e) {
      this.tokens = [], this.tokens.links = /* @__PURE__ */ Object.create(null), this.options = e || $, this.options.tokenizer = this.options.tokenizer || new I(), this.tokenizer = this.options.tokenizer, this.tokenizer.options = this.options, this.tokenizer.lexer = this, this.inlineQueue = [], this.state = { inLink: false, inRawBlock: false, linkEmitted: false, linkParenPossible: true, top: true, inBlockquote: false };
      let t = { other: x, block: le.normal, inline: Y.normal };
      this.options.pedantic ? (t.block = le.pedantic, t.inline = Y.pedantic) : this.options.gfm && (t.block = le.gfm, this.options.breaks ? t.inline = Y.breaks : t.inline = Y.gfm), this.tokenizer.rules = t;
    }
    static get rules() {
      return { block: le, inline: Y };
    }
    static lex(e, t) {
      return new l(t).lex(e);
    }
    static lexInline(e, t) {
      let n = new l(t);
      return e.includes("\r") && (e = e.replace(x.carriageReturn, `
`)), n.inlineTokens(e);
    }
    lex(e) {
      e = e.replace(x.carriageReturn, `
`), this.blockTokens(e, this.tokens);
      for (let t = 0; t < this.inlineQueue.length; t++) {
        let n = this.inlineQueue[t];
        this.state.inRawBlock = false, this.inlineTokens(n.src, n.tokens);
      }
      return this.inlineQueue = [], this.tokens;
    }
    blockTokens(e, t = [], n = false) {
      this.tokenizer.lexer = this;
      let r = this.state.lastToken;
      this.options.pedantic && (e = e.replace(x.tabCharGlobal, "    ").replace(x.spaceLine, ""));
      let s = 1 / 0, i, o = this.options.gfm && !this.options.pedantic && this.tokenizer.paragraph === I.prototype.paragraph;
      for (; e; ) {
        if (e.length < s) s = e.length;
        else {
          this.infiniteLoopError(e.charCodeAt(0));
          break;
        }
        this.state.lastToken = t.at(-1);
        let a;
        if (this.options.extensions?.block?.some((u) => (a = u.call({ lexer: this }, e, t)) ? (e = e.substring(a.raw.length), t.push(a), true) : false)) continue;
        if (a = this.tokenizer.space(e)) {
          e = e.substring(a.raw.length);
          let u = t.at(-1);
          a.raw.length === 1 && u !== void 0 ? u.raw += `
` : t.push(a);
          continue;
        }
        if (a = this.tokenizer.code(e)) {
          e = e.substring(a.raw.length);
          let u = t.at(-1);
          u?.type === "paragraph" || u?.type === "text" ? (u.raw += (u.raw.endsWith(`
`) ? "" : `
`) + a.raw, u.text += `
` + a.text, this.inlineQueue.at(-1).src = u.text) : t.push(a);
          continue;
        }
        if (a = this.tokenizer.fences(e)) {
          e = e.substring(a.raw.length), t.push(a);
          continue;
        }
        if (a = this.tokenizer.heading(e)) {
          e = e.substring(a.raw.length), t.push(a);
          continue;
        }
        if (a = this.tokenizer.hr(e)) {
          e = e.substring(a.raw.length), t.push(a);
          continue;
        }
        if (a = this.tokenizer.blockquote(e)) {
          e = e.substring(a.raw.length), t.push(a);
          continue;
        }
        if (a = this.tokenizer.list(e)) {
          e = e.substring(a.raw.length), t.push(a);
          continue;
        }
        if (a = this.tokenizer.html(e)) {
          e = e.substring(a.raw.length), t.push(a);
          continue;
        }
        if (a = this.tokenizer.def(e)) {
          e = e.substring(a.raw.length);
          let u = t.at(-1);
          u?.type === "paragraph" || u?.type === "text" ? (u.raw += (u.raw.endsWith(`
`) ? "" : `
`) + a.raw, u.text += `
` + a.raw, this.inlineQueue.at(-1).src = u.text) : (this.tokens.links[a.tag] || (this.tokens.links[a.tag] = { href: a.href, title: a.title }), t.push(a));
          continue;
        }
        if (a = this.tokenizer.table(e)) {
          e = e.substring(a.raw.length), t.push(a);
          continue;
        }
        if (a = this.tokenizer.lheading(e)) {
          e = e.substring(a.raw.length), t.push(a);
          continue;
        }
        let p = e;
        if (this.options.extensions?.startBlock) {
          let u = 1 / 0, d = e.slice(1), k;
          this.options.extensions.startBlock.forEach((g) => {
            k = g.call({ lexer: this }, d), typeof k == "number" && k >= 0 && (u = Math.min(u, k));
          }), u < 1 / 0 && u >= 0 && (p = e.substring(0, u + 1));
        }
        if (this.state.top && (a = this.tokenizer.paragraph(p))) {
          let u = t.at(-1);
          (n || u === i && o) && u?.type === "paragraph" ? (u.raw += (u.raw.endsWith(`
`) ? "" : `
`) + a.raw, u.text += `
` + a.text, this.inlineQueue.pop(), this.inlineQueue.at(-1).src = u.text, i = u) : (t.push(a), i = a), n = p.length !== e.length, e = e.substring(a.raw.length);
          continue;
        }
        if (a = this.tokenizer.text(e)) {
          e = e.substring(a.raw.length);
          let u = t.at(-1);
          u?.type === "text" ? (u.raw += (u.raw.endsWith(`
`) ? "" : `
`) + a.raw, u.text += `
` + a.text, this.inlineQueue.pop(), this.inlineQueue.at(-1).src = u.text) : t.push(a);
          continue;
        }
        if (e) {
          this.infiniteLoopError(e.charCodeAt(0));
          break;
        }
      }
      return this.state.top = true, this.state.lastToken = r, t;
    }
    inline(e, t = []) {
      return this.inlineQueue.push({ src: e, tokens: t }), t;
    }
    linkInText(e) {
      if (!e.includes("[")) return false;
      let t = this.tokenizer.rules.inline.link;
      for (let n of e.matchAll(this.tokenizer.rules.inline.blockSkip)) if (t.test(n[0]) && e.charAt(n.index - 1) !== "!") return true;
      for (let n of e.matchAll(this.tokenizer.rules.inline.reflinkSearch)) {
        let r = n[0], s = r.lastIndexOf("[");
        if (!(r.charAt(0) === "!" || !Object.hasOwn(this.tokens.links, te(r.slice(s + 1, -1), this.options.pedantic))) && !(s > 1 && this.linkInText(r.slice(1, s - 1)))) return true;
      }
      return false;
    }
    inlineTokens(e, t = []) {
      this.tokenizer.lexer = this;
      let n = this.state.linkParenPossible;
      this.state.linkParenPossible = e.includes(")");
      try {
        return this.#t(e, t);
      } finally {
        this.state.linkParenPossible = n;
      }
    }
    #t(e, t) {
      let n = e.includes("*") || e.includes("_") || e.includes("~"), r = n || this.options.hooks?.emStrongMask || this.tokenizer.emStrong !== I.prototype.emStrong || this.tokenizer.del !== I.prototype.del ? this.#r(e) : e;
      if (!n) return this.#e(e, r, t);
      it(this.tokenizer, r);
      try {
        return this.#e(e, r, t);
      } finally {
        ot(this.tokenizer);
      }
    }
    #e(e, t, n) {
      let r = false, s = "", i = 1 / 0;
      for (; e; ) {
        if (e.length < i) i = e.length;
        else {
          this.infiniteLoopError(e.charCodeAt(0));
          break;
        }
        r || (s = ""), r = false;
        let o;
        if (this.options.extensions?.inline?.some((u) => (o = u.call({ lexer: this }, e, n)) ? (e = e.substring(o.raw.length), n.push(o), true) : false)) continue;
        if (o = this.tokenizer.escape(e)) {
          e = e.substring(o.raw.length), n.push(o);
          continue;
        }
        if (o = this.tokenizer.tag(e)) {
          e = e.substring(o.raw.length), n.push(o);
          continue;
        }
        if (o = this.tokenizer.link(e)) {
          e = e.substring(o.raw.length), n.push(o);
          continue;
        }
        if (o = this.tokenizer.reflink(e, this.tokens.links)) {
          e = e.substring(o.raw.length);
          let u = n.at(-1);
          o.type === "text" && u?.type === "text" ? (u.raw += o.raw, u.text += o.text) : n.push(o);
          continue;
        }
        let a = e[0];
        if (a === "*" || a === "_") {
          let u = t.length - e.length;
          if (fe(this.tokenizer, t, a) <= u) {
            let k = 1;
            for (; k < e.length && e.charCodeAt(k) === a.charCodeAt(0); ) k++;
            let g = e.substring(0, k), c = n.at(-1);
            c?.type === "text" && !!c.escaped === this.state.inRawBlock ? (c.raw += g, c.text += g) : n.push({ type: "text", raw: g, text: g, escaped: this.state.inRawBlock }), e = e.substring(k), s = a, r = true;
            continue;
          }
        } else if (a === "~") {
          let u = t.length - e.length;
          if (xe(this.tokenizer, t) <= u) {
            let k = 1;
            for (; k < e.length && e.charCodeAt(k) === 126; ) k++;
            let g = e.substring(0, k), c = n.at(-1);
            c?.type === "text" && !!c.escaped === this.state.inRawBlock ? (c.raw += g, c.text += g) : n.push({ type: "text", raw: g, text: g, escaped: this.state.inRawBlock }), e = e.substring(k), s = a, r = true;
            continue;
          }
        }
        if (o = this.tokenizer.emStrong(e, t, s)) {
          e = e.substring(o.raw.length), n.push(o);
          continue;
        }
        if (o = this.tokenizer.codespan(e)) {
          e = e.substring(o.raw.length), n.push(o);
          continue;
        }
        if (o = this.tokenizer.br(e)) {
          e = e.substring(o.raw.length), n.push(o);
          continue;
        }
        if (o = this.tokenizer.del(e, t, s)) {
          e = e.substring(o.raw.length), n.push(o);
          continue;
        }
        if (o = this.tokenizer.autolink(e)) {
          e = e.substring(o.raw.length), n.push(o);
          continue;
        }
        if (!this.state.inLink && (o = this.tokenizer.url(e))) {
          e = e.substring(o.raw.length), n.push(o);
          continue;
        }
        let p = e;
        if (this.options.extensions?.startInline) {
          let u = 1 / 0, d = e.slice(1), k;
          this.options.extensions.startInline.forEach((g) => {
            k = g.call({ lexer: this }, d), typeof k == "number" && k >= 0 && (u = Math.min(u, k));
          }), u < 1 / 0 && u >= 0 && (p = e.substring(0, u + 1));
        }
        if (o = this.tokenizer.inlineText(p)) {
          e = e.substring(o.raw.length), o.raw.slice(-1) !== "_" && (s = o.raw.slice(-1)), r = true;
          let u = n.at(-1);
          u?.type === "text" ? (u.raw += o.raw, u.text += o.text) : n.push(o);
          continue;
        }
        if (e) {
          this.infiniteLoopError(e.charCodeAt(0));
          break;
        }
      }
      return n;
    }
    #n(e, t) {
      let { blockSkip: n, tag: r, autolink: s } = this.tokenizer.rules.inline, i = "", o = 0, a;
      for (n.lastIndex = 0; a = n.exec(e); ) {
        let p = a.index + (a[2] ? a[2].length : 0), u = a.index + a[0].length;
        if (e.charAt(p) === "<") {
          let d = t.slice(p), k = r.exec(d) || s.exec(d);
          if (!k) {
            n.lastIndex = p + 1;
            continue;
          }
          u = p + k[0].length, n.lastIndex = u;
        }
        i += e.slice(o, p) + "[" + "a".repeat(u - p - 2) + "]", o = u;
      }
      return i + e.slice(o);
    }
    #r(e) {
      let t = e;
      if (this.tokens.links && e.includes("[")) {
        let n = this.tokenizer.rules.inline.reflinkSearch, r = (s) => {
          let i = s.lastIndexOf("[");
          if (!Object.hasOwn(this.tokens.links, te(s.slice(i + 1, -1), this.options.pedantic))) return s;
          if (i > 1 && s.charAt(0) !== "!") {
            let o = s.slice(1, i - 1);
            if (this.linkInText(o)) return "[" + o.replace(n, r) + "][" + "a".repeat(s.length - i - 2) + "]";
          }
          return "[" + "a".repeat(s.length - 2) + "]";
        };
        t = t.replace(n, r);
      }
      return t = t.replace(this.tokenizer.rules.inline.anyPunctuationOutsideCode, (n, r, s) => s ? "+".repeat(n.length) : r ? r + n.slice(r.length, -r.length).replace(/`/g, "+") + r : n), t = this.#n(t, e), t = this.options.hooks?.emStrongMask?.call({ lexer: this }, t) ?? t, t;
    }
    infiniteLoopError(e) {
      let t = "Infinite loop on byte: " + e;
      if (this.options.silent) console.error(t);
      else throw new Error(t);
    }
  };
  function Be(l3, e = false) {
    let t;
    for (let n = 0; n < l3.length; n++) {
      let r = l3[n], s = r;
      if (r.type === "codespan" || r.type === "escape" || e && r.type === "text") {
        let i = P(r.text, true);
        i !== r.text && (s = { ...r, text: i });
      } else if (r.type === "link" && r.autolink) {
        let i = P(r.text, true), o = r.tokens, a = o && (o.length === 1 && o[0].type === "text" && o[0].text === r.text ? i !== r.text ? [{ ...o[0], text: i }] : o : Be(o, true));
        (i !== r.text || a !== o) && (s = a !== o ? { ...r, text: i, tokens: a } : { ...r, text: i });
      } else if ("tokens" in r && r.tokens) {
        let i = Be(r.tokens, e);
        i !== r.tokens && (s = { ...r, tokens: i });
      }
      s !== r ? (t || (t = l3.slice(0, n)), t.push(s)) : t && t.push(r);
    }
    return t || l3;
  }
  var D = class {
    options;
    parser;
    constructor(e) {
      this.options = e || $;
    }
    space(e) {
      return "";
    }
    code({ text: e, lang: t, escaped: n }) {
      let r = (t || "").trim().match(x.notSpaceStart)?.[0], s = e ? e.replace(x.endingNewline, "") + `
` : "";
      return r ? '<pre><code class="language-' + P(r) + '">' + (n ? s : P(s, true)) + `</code></pre>
` : "<pre><code>" + (n ? s : P(s, true)) + `</code></pre>
`;
    }
    blockquote({ tokens: e }) {
      return `<blockquote>
${this.parser.parse(e)}</blockquote>
`;
    }
    html({ text: e }) {
      return e;
    }
    def(e) {
      return "";
    }
    heading({ tokens: e, depth: t }) {
      return `<h${t}>${this.parser.parseInline(e)}</h${t}>
`;
    }
    hr(e) {
      return `<hr>
`;
    }
    list(e) {
      let t = e.ordered, n = e.start, r = "";
      for (let o = 0; o < e.items.length; o++) {
        let a = e.items[o];
        r += this.listitem(a);
      }
      let s = t ? "ol" : "ul", i = t && n !== 1 ? ' start="' + n + '"' : "";
      return "<" + s + i + `>
` + r + "</" + s + `>
`;
    }
    listitem(e) {
      return `<li>${this.parser.parse(e.tokens)}</li>
`;
    }
    checkbox({ checked: e }) {
      return "<input " + (e ? 'checked="" ' : "") + 'disabled="" type="checkbox"> ';
    }
    paragraph({ tokens: e }) {
      return `<p>${this.parser.parseInline(e)}</p>
`;
    }
    table(e) {
      let t = "", n = "";
      for (let s = 0; s < e.header.length; s++) n += this.tablecell(e.header[s]);
      t += this.tablerow({ text: n });
      let r = "";
      for (let s = 0; s < e.rows.length; s++) {
        let i = e.rows[s];
        n = "";
        for (let o = 0; o < i.length; o++) n += this.tablecell(i[o]);
        r += this.tablerow({ text: n });
      }
      return r && (r = `<tbody>${r}</tbody>`), `<table>
<thead>
` + t + `</thead>
` + r + `</table>
`;
    }
    tablerow({ text: e }) {
      return `<tr>
${e}</tr>
`;
    }
    tablecell(e) {
      let t = this.parser.parseInline(e.tokens), n = e.header ? "th" : "td";
      return (e.align ? `<${n} align="${e.align}">` : `<${n}>`) + t + `</${n}>
`;
    }
    strong({ tokens: e }) {
      return `<strong>${this.parser.parseInline(e)}</strong>`;
    }
    em({ tokens: e }) {
      return `<em>${this.parser.parseInline(e)}</em>`;
    }
    codespan({ text: e }) {
      return `<code>${P(e, true)}</code>`;
    }
    br(e) {
      return "<br>";
    }
    del({ tokens: e }) {
      return `<del>${this.parser.parseInline(e)}</del>`;
    }
    link({ href: e, title: t, text: n, tokens: r, autolink: s }) {
      let i = s ? P(n, true) : this.parser.parseInline(r), o = Ae(e);
      if (o === null) return i;
      e = P(o, s);
      let a = '<a href="' + e + '"';
      return t && (a += ' title="' + P(t) + '"'), a += ">" + i + "</a>", a;
    }
    image({ href: e, title: t, text: n, tokens: r }) {
      r && (n = this.parser.parseInline(Be(r), this.parser.textRenderer));
      let s = Ae(e);
      if (s === null) return P(n);
      e = s;
      let i = `<img src="${P(e)}" alt="${P(n)}"`;
      return t && (i += ` title="${P(t)}"`), i += ">", i;
    }
    text(e) {
      return "tokens" in e && e.tokens ? this.parser.parseInline(e.tokens) : "escaped" in e && e.escaped ? e.text : P(e.text);
    }
  };
  var j = class {
    parser;
    strong({ text: e, tokens: t }) {
      return t ? this.parser.parseInline(t, this) : e;
    }
    em({ text: e, tokens: t }) {
      return t ? this.parser.parseInline(t, this) : e;
    }
    codespan({ text: e }) {
      return e;
    }
    del({ text: e, tokens: t }) {
      return t ? this.parser.parseInline(t, this) : e;
    }
    html({ text: e }) {
      return e;
    }
    text({ text: e }) {
      return e;
    }
    link({ text: e, tokens: t }) {
      return t ? this.parser.parseInline(t, this) : e;
    }
    image({ text: e, tokens: t }) {
      return t ? this.parser.parseInline(t, this) : e;
    }
    br() {
      return `
`;
    }
    checkbox({ raw: e }) {
      return e;
    }
  };
  var S = class l2 {
    options;
    renderer;
    textRenderer;
    constructor(e) {
      this.options = e || $, this.options.renderer = this.options.renderer || new D(), this.renderer = this.options.renderer, this.renderer.options = this.options, this.renderer.parser = this, this.textRenderer = new j(), this.textRenderer.parser = this;
    }
    static parse(e, t) {
      return new l2(t).parse(e);
    }
    static parseInline(e, t) {
      return new l2(t).parseInline(e);
    }
    parse(e) {
      this.renderer.parser = this;
      let t = "";
      for (let n = 0; n < e.length; n++) {
        let r = e[n], s = this.options.extensions?.renderers;
        if (s && Object.hasOwn(s, r.type) && s[r.type]) {
          let o = r, a = s[o.type].call({ parser: this }, o);
          if (a !== false || !["space", "hr", "heading", "code", "table", "blockquote", "list", "checkbox", "html", "def", "paragraph", "text"].includes(o.type)) {
            t += a === false ? "" : a ?? "";
            continue;
          }
        }
        let i = r;
        switch (i.type) {
          case "space": {
            t += this.renderer.space(i);
            break;
          }
          case "hr": {
            t += this.renderer.hr(i);
            break;
          }
          case "heading": {
            t += this.renderer.heading(i);
            break;
          }
          case "code": {
            t += this.renderer.code(i);
            break;
          }
          case "table": {
            t += this.renderer.table(i);
            break;
          }
          case "blockquote": {
            t += this.renderer.blockquote(i);
            break;
          }
          case "list": {
            t += this.renderer.list(i);
            break;
          }
          case "checkbox": {
            t += this.renderer.checkbox(i);
            break;
          }
          case "html": {
            t += this.renderer.html(i);
            break;
          }
          case "def": {
            t += this.renderer.def(i);
            break;
          }
          case "paragraph": {
            t += this.renderer.paragraph(i);
            break;
          }
          case "text": {
            t += this.renderer.text(i);
            break;
          }
          default: {
            let o = 'Token with "' + i.type + '" type was not found.';
            if (this.options.silent) return console.error(o), "";
            throw new Error(o);
          }
        }
      }
      return t;
    }
    parseInline(e, t = this.renderer) {
      t.parser = this;
      let n = "";
      for (let r = 0; r < e.length; r++) {
        let s = e[r], i = this.options.extensions?.renderers;
        if (i && Object.hasOwn(i, s.type) && i[s.type]) {
          let a = i[s.type].call({ parser: this }, s);
          if (a !== false || !["escape", "html", "link", "image", "checkbox", "strong", "em", "codespan", "br", "del", "text"].includes(s.type)) {
            n += a === false ? "" : a ?? "";
            continue;
          }
        }
        let o = s;
        switch (o.type) {
          case "escape": {
            n += t.text(o);
            break;
          }
          case "html": {
            n += t.html(o);
            break;
          }
          case "link": {
            n += t.link(o);
            break;
          }
          case "image": {
            n += t.image(o);
            break;
          }
          case "checkbox": {
            n += t.checkbox(o);
            break;
          }
          case "strong": {
            n += t.strong(o);
            break;
          }
          case "em": {
            n += t.em(o);
            break;
          }
          case "codespan": {
            n += t.codespan(o);
            break;
          }
          case "br": {
            n += t.br(o);
            break;
          }
          case "del": {
            n += t.del(o);
            break;
          }
          case "text": {
            n += t.text(o);
            break;
          }
          default: {
            let a = 'Token with "' + o.type + '" type was not found.';
            if (this.options.silent) return console.error(a), "";
            throw new Error(a);
          }
        }
      }
      return n;
    }
  };
  var z = class {
    options;
    block;
    constructor(e) {
      this.options = e || $;
    }
    static passThroughHooks = /* @__PURE__ */ new Set(["preprocess", "postprocess", "processAllTokens", "emStrongMask"]);
    static passThroughHooksRespectAsync = /* @__PURE__ */ new Set(["preprocess", "postprocess", "processAllTokens"]);
    preprocess(e) {
      return e;
    }
    postprocess(e) {
      return e;
    }
    processAllTokens(e) {
      return e;
    }
    emStrongMask(e) {
      return e;
    }
    provideLexer(e = this.block) {
      return e ? y.lex : y.lexInline;
    }
    provideParser(e = this.block) {
      return e ? S.parse : S.parseInline;
    }
  };
  function F(l3, e) {
    if (Array.isArray(e)) for (let t = 0; t < e.length; t++) l3.push(e[t]);
    else l3.push(e);
  }
  var ue = class {
    defaults = X();
    options = this.setOptions;
    parse = this.parseMarkdown(true);
    parseInline = this.parseMarkdown(false);
    Parser = S;
    Renderer = D;
    TextRenderer = j;
    Lexer = y;
    Tokenizer = I;
    Hooks = z;
    constructor(...e) {
      this.use(...e);
    }
    walkTokens(e, t) {
      let n = [];
      for (let r of e) switch (F(n, t.call(this, r)), r.type) {
        case "table": {
          let s = r;
          for (let i of s.header) F(n, this.walkTokens(i.tokens, t));
          for (let i of s.rows) for (let o of i) F(n, this.walkTokens(o.tokens, t));
          break;
        }
        case "list": {
          let s = r;
          F(n, this.walkTokens(s.items, t));
          break;
        }
        default: {
          let s = r;
          this.defaults.extensions?.childTokens?.[s.type] ? this.defaults.extensions.childTokens[s.type].forEach((i) => {
            if (s[i]) {
              let o = s[i].flat(1 / 0);
              F(n, this.walkTokens(o, t));
            }
          }) : s.tokens && F(n, this.walkTokens(s.tokens, t));
        }
      }
      return n;
    }
    use(...e) {
      let t = this.defaults.extensions || { renderers: /* @__PURE__ */ Object.create(null), childTokens: /* @__PURE__ */ Object.create(null) };
      return e.forEach((n) => {
        let r = { ...n };
        if (r.async = this.defaults.async || r.async || false, n.extensions && (n.extensions.forEach((s) => {
          if (!s.name) throw new Error("extension name required");
          if ("renderer" in s && s.renderer) {
            let i = s.renderer, o = t.renderers[s.name];
            o ? t.renderers[s.name] = function(...a) {
              let p = i.apply(this, a);
              return p === false && (p = o.apply(this, a)), p;
            } : t.renderers[s.name] = i;
          }
          if ("tokenizer" in s && s.tokenizer) {
            if (!s.level || s.level !== "block" && s.level !== "inline") throw new Error("extension level must be 'block' or 'inline'");
            let i = t[s.level];
            i ? i.unshift(s.tokenizer) : t[s.level] = [s.tokenizer], s.start && (s.level === "block" ? t.startBlock ? t.startBlock.push(s.start) : t.startBlock = [s.start] : s.level === "inline" && (t.startInline ? t.startInline.push(s.start) : t.startInline = [s.start]));
          }
          "childTokens" in s && s.childTokens && (t.childTokens[s.name] = s.childTokens);
        }), r.extensions = t), n.renderer) {
          let s = this.defaults.renderer || new D(this.defaults);
          for (let i in n.renderer) {
            if (!(i in s)) throw new Error(`renderer '${i}' does not exist`);
            if (["options", "parser"].includes(i)) continue;
            let o = i, a = n.renderer[o];
            if (a === void 0) continue;
            let p = s[o];
            s[o] = (...u) => {
              let d = a.apply(s, u);
              return d === false && (d = p.apply(s, u)), d === false ? "" : d ?? "";
            };
          }
          r.renderer = s;
        }
        if (n.tokenizer) {
          let s = this.defaults.tokenizer || new I(this.defaults);
          for (let i in n.tokenizer) {
            if (!(i in s)) throw new Error(`tokenizer '${i}' does not exist`);
            if (["options", "rules", "lexer"].includes(i)) continue;
            let o = i, a = n.tokenizer[o];
            if (a === void 0) continue;
            let p = s[o];
            s[o] = (...u) => {
              let d = a.apply(s, u);
              return d === false && (d = p.apply(s, u)), d;
            };
          }
          r.tokenizer = s;
        }
        if (n.hooks) {
          let s = this.defaults.hooks || new z();
          for (let i in n.hooks) {
            if (!(i in s)) throw new Error(`hook '${i}' does not exist`);
            if (["options", "block"].includes(i)) continue;
            let o = i, a = n.hooks[o];
            if (a === void 0) continue;
            let p = s[o];
            if (z.passThroughHooks.has(i)) {
              let u = z.passThroughHooksRespectAsync.has(i);
              s[o] = function(d) {
                let k = (this && typeof this == "object" ? "options" in this && this.options ? this : "lexer" in this ? this.lexer?.options?.hooks : void 0 : void 0) ?? s;
                if (u && k.options.async) return (async () => {
                  let c = await a.call(k, d);
                  return p.call(k, c);
                })();
                let g = a.call(k, d);
                return p.call(k, g);
              };
            } else s[o] = function(...u) {
              let d = this && typeof this == "object" && this.options ? this : s;
              if (d.options.async) return (async () => {
                let g = await a.apply(d, u);
                return g === false && (g = await p.apply(d, u)), g;
              })();
              let k = a.apply(d, u);
              return k === false && (k = p.apply(d, u)), k;
            };
          }
          r.hooks = s;
        }
        if (n.walkTokens) {
          let s = this.defaults.walkTokens, i = n.walkTokens;
          r.walkTokens = function(o) {
            let a = [];
            return F(a, i.call(this, o)), s && F(a, s.call(this, o)), a;
          };
        }
        this.defaults = { ...this.defaults, ...r };
      }), this;
    }
    setOptions(e) {
      return this.defaults = { ...this.defaults, ...e }, this;
    }
    lexer(e, t) {
      return y.lex(e, t ?? this.defaults);
    }
    parser(e, t) {
      return S.parse(e, t ?? this.defaults);
    }
    parseMarkdown(e) {
      return (n, r) => {
        let s = { ...r }, i = { ...this.defaults, ...s }, o = this.onError(!!i.silent, !!i.async);
        if (this.defaults.async === true && s.async === false) return o(new Error("marked(): The async option was set to true by an extension. Remove async: false from the parse options object to return a Promise."));
        if (typeof n > "u" || n === null) return o(new Error("marked(): input parameter is undefined or null"));
        if (typeof n != "string") return o(new Error("marked(): input parameter is of type " + Object.prototype.toString.call(n) + ", string expected"));
        if (i.hooks && ((i.async || i.hooks !== this.defaults.hooks) && Object.getPrototypeOf(i.hooks) === z.prototype && (i.hooks = Object.assign(Object.create(z.prototype), i.hooks)), i.hooks.options = i, i.hooks.block = e), i.async) return (async () => {
          let a = i.hooks ? await i.hooks.preprocess(n) : n, u = await (i.hooks ? await i.hooks.provideLexer(e) : e ? y.lex : y.lexInline)(a, i), d = i.hooks ? await i.hooks.processAllTokens(u) : u;
          i.walkTokens && await Promise.all(this.walkTokens(d, i.walkTokens));
          let g = await (i.hooks ? await i.hooks.provideParser(e) : e ? S.parse : S.parseInline)(d, i);
          return i.hooks ? await i.hooks.postprocess(g) : g;
        })().catch(o);
        try {
          i.hooks && (n = i.hooks.preprocess(n));
          let p = (i.hooks ? i.hooks.provideLexer(e) : e ? y.lex : y.lexInline)(n, i);
          i.hooks && (p = i.hooks.processAllTokens(p)), i.walkTokens && this.walkTokens(p, i.walkTokens);
          let d = (i.hooks ? i.hooks.provideParser(e) : e ? S.parse : S.parseInline)(p, i);
          return i.hooks && (d = i.hooks.postprocess(d)), d;
        } catch (a) {
          return o(a);
        }
      };
    }
    onError(e, t) {
      return (n) => {
        let r = n instanceof Error ? n : new Error(String(n)), s = r.message + `
Please report this to https://github.com/markedjs/marked.`;
        if (e) {
          let i = "<p>An error occurred:</p><pre>" + P(s, true) + "</pre>";
          return t ? Promise.resolve(i) : i;
        }
        try {
          r.message = s;
        } catch {
        }
        if (t) return Promise.reject(r);
        throw r;
      };
    }
  };
  var U = new ue();
  function T(l3, e) {
    return U.parse(l3, e);
  }
  function xn(l3, e) {
    return U.parseInline(l3, e);
  }
  T.options = T.setOptions = function(l3) {
    return U.setOptions(l3), T.defaults = U.defaults, Oe(T.defaults), T;
  };
  T.getDefaults = X;
  T.defaults = $;
  function mn(...l3) {
    return U.use(...l3), T.defaults = U.defaults, Oe(T.defaults), T;
  }
  T.use = mn;
  T.walkTokens = function(l3, e) {
    return U.walkTokens(l3, e);
  };
  T.parseInline = xn;
  T.Parser = S;
  T.parser = S.parse;
  T.Renderer = D;
  T.TextRenderer = j;
  T.Lexer = y;
  T.lexer = y.lex;
  T.Tokenizer = I;
  T.Hooks = z;
  T.parse = T;
  var lr = T.options;
  var ur = T.setOptions;
  var pr = T.walkTokens;
  var cr = T.parseInline;
  var dr = S.parse;
  var gr = y.lex;

  // node_modules/.pnpm/dompurify@3.5.1/node_modules/dompurify/dist/purify.es.mjs
  function _OverloadYield(e, d) {
    this.v = e, this.k = d;
  }
  function _arrayLikeToArray(r, a) {
    (null == a || a > r.length) && (a = r.length);
    for (var e = 0, n = Array(a); e < a; e++) n[e] = r[e];
    return n;
  }
  function _iterableToArrayLimit(r, t) {
    var e = null == r ? null : "undefined" != typeof Symbol && r[Symbol.iterator] || r["@@iterator"];
    if (Array.isArray(r) && (null == e || e === ("undefined" != typeof Symbol && [][Symbol.iterator]) || e === []["@@iterator"])) return r;
    if (null != e) {
      var l3, n, i, a, u = [], o = true, f = false;
      try {
        if (i = (e = e.call(r)).next, 0 === t) {
          if (Object(e) !== e) return;
          o = false;
        } else for (; !(o = (l3 = i.call(e)).done) && (u.push(l3.value), u.length !== t); o = true) ;
      } catch (r2) {
        f = true, n = r2;
      } finally {
        try {
          if (!o && null != e.return && (a = e.return(), Object(a) !== a)) return;
        } finally {
          if (f) throw n;
        }
      }
      return u;
    }
  }
  function _nonIterableRest() {
    throw new TypeError("Invalid attempt to destructure non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");
  }
  function _slicedToArray(r, e) {
    return _iterableToArrayLimit(r, e) || _unsupportedIterableToArray(r, e) || _nonIterableRest();
  }
  function _unsupportedIterableToArray(r, a) {
    if (r) {
      if ("string" == typeof r) return _arrayLikeToArray(r, a);
      var t = {}.toString.call(r).slice(8, -1);
      return "Object" === t && r.constructor && (t = r.constructor.name), "Map" === t || "Set" === t ? Array.from(r) : "Arguments" === t || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(t) ? _arrayLikeToArray(r, a) : void 0;
    }
  }
  function AsyncGenerator(e) {
    var t, n;
    function resume(t2, n2) {
      try {
        var r = e[t2](n2), o = r.value, u = o instanceof _OverloadYield;
        Promise.resolve(u ? o.v : o).then(function(n3) {
          if (u) {
            var i = "return" === t2 && o.k ? t2 : "next";
            if (!o.k || n3.done) return resume(i, n3);
            n3 = e[i](n3).value;
          }
          settle(!!r.done, n3);
        }, function(e2) {
          resume("throw", e2);
        });
      } catch (e2) {
        settle(2, e2);
      }
    }
    function settle(e2, r) {
      2 === e2 ? t.reject(r) : t.resolve({
        value: r,
        done: e2
      }), (t = t.next) ? resume(t.key, t.arg) : n = null;
    }
    this._invoke = function(e2, r) {
      return new Promise(function(o, u) {
        var i = {
          key: e2,
          arg: r,
          resolve: o,
          reject: u,
          next: null
        };
        n ? n = n.next = i : (t = n = i, resume(e2, r));
      });
    }, "function" != typeof e.return && (this.return = void 0);
  }
  AsyncGenerator.prototype["function" == typeof Symbol && Symbol.asyncIterator || "@@asyncIterator"] = function() {
    return this;
  }, AsyncGenerator.prototype.next = function(e) {
    return this._invoke("next", e);
  }, AsyncGenerator.prototype.throw = function(e) {
    return this._invoke("throw", e);
  }, AsyncGenerator.prototype.return = function(e) {
    return this._invoke("return", e);
  };
  var entries = Object.entries;
  var objectKeys = Object.keys;
  var setPrototypeOf = Object.setPrototypeOf;
  var isFrozen = Object.isFrozen;
  var getPrototypeOf = Object.getPrototypeOf;
  var getOwnPropertyDescriptor = Object.getOwnPropertyDescriptor;
  var freeze = Object.freeze;
  var seal = Object.seal;
  var create = Object.create;
  var _ref = typeof Reflect !== "undefined" && Reflect;
  var apply = _ref.apply;
  var construct = _ref.construct;
  if (!freeze) freeze = function freeze2(x2) {
    return x2;
  };
  if (!seal) seal = function seal2(x2) {
    return x2;
  };
  if (!apply) apply = function apply2(func, thisArg) {
    for (var _len = arguments.length, args = new Array(_len > 2 ? _len - 2 : 0), _key = 2; _key < _len; _key++) args[_key - 2] = arguments[_key];
    return func.apply(thisArg, args);
  };
  if (!construct) construct = function construct2(Func) {
    for (var _len2 = arguments.length, args = new Array(_len2 > 1 ? _len2 - 1 : 0), _key2 = 1; _key2 < _len2; _key2++) args[_key2 - 1] = arguments[_key2];
    return new Func(...args);
  };
  var arrayForEach = unapply(Array.prototype.forEach);
  var arrayLastIndexOf = unapply(Array.prototype.lastIndexOf);
  var arrayPop = unapply(Array.prototype.pop);
  var arrayPush = unapply(Array.prototype.push);
  var arraySlice = unapply(Array.prototype.slice);
  var arraySplice = unapply(Array.prototype.splice);
  var arrayIsArray = Array.isArray;
  var setCreate = unconstruct(Set);
  var setAdd = unapply(Set.prototype.add);
  var setHas = unapply(Set.prototype.has);
  var setDelete = unapply(Set.prototype.delete);
  var mapCreate = unconstruct(Map);
  var mapGet = unapply(Map.prototype.get);
  var mapSet = unapply(Map.prototype.set);
  var stringToLowerCase = unapply(String.prototype.toLowerCase);
  var stringToString = unapply(String.prototype.toString);
  var stringMatch = unapply(String.prototype.match);
  var stringReplace = unapply(String.prototype.replace);
  var stringIndexOf = unapply(String.prototype.indexOf);
  var stringTrim = unapply(String.prototype.trim);
  var numberToString = unapply(Number.prototype.toString);
  var booleanToString = unapply(Boolean.prototype.toString);
  var bigintToString = typeof BigInt === "undefined" ? null : unapply(BigInt.prototype.toString);
  var symbolToString = typeof Symbol === "undefined" ? null : unapply(Symbol.prototype.toString);
  var objectHasOwnProperty = unapply(Object.prototype.hasOwnProperty);
  var objectToString = unapply(Object.prototype.toString);
  var regExpTestRaw = RegExp.prototype.test;
  var regExpTest = function regExpTest2(regExp, value) {
    if (regExp instanceof RegExp) regExp.lastIndex = 0;
    return apply(regExpTestRaw, regExp, [value]);
  };
  var typeErrorCreate = unconstruct(TypeError);
  function unapply(func) {
    return function(thisArg) {
      for (var _len3 = arguments.length, args = new Array(_len3 > 1 ? _len3 - 1 : 0), _key3 = 1; _key3 < _len3; _key3++) args[_key3 - 1] = arguments[_key3];
      return apply(func, thisArg, args);
    };
  }
  function unconstruct(Func) {
    return function() {
      for (var _len4 = arguments.length, args = new Array(_len4), _key4 = 0; _key4 < _len4; _key4++) args[_key4] = arguments[_key4];
      return construct(Func, args);
    };
  }
  function addToSet(set, array) {
    let transformCaseFunc = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : stringToLowerCase;
    if (setPrototypeOf) setPrototypeOf(set, null);
    if (!arrayIsArray(array)) return set;
    let l3 = array.length;
    while (l3--) {
      let element = array[l3];
      if (typeof element === "string") {
        const lcElement = transformCaseFunc(element);
        if (lcElement !== element) {
          if (!isFrozen(array)) array[l3] = lcElement;
          element = lcElement;
        }
      }
      set[element] = true;
    }
    return set;
  }
  function cleanArray(array) {
    for (let index = 0; index < array.length; index++) if (!objectHasOwnProperty(array, index)) array[index] = null;
    return array;
  }
  function clone(object) {
    const newObject = create(null);
    for (const _ref2 of entries(object)) {
      var _ref3 = _slicedToArray(_ref2, 2);
      const property = _ref3[0];
      const value = _ref3[1];
      if (objectHasOwnProperty(object, property)) {
        if (arrayIsArray(value)) newObject[property] = cleanArray(value);
        else if (value && typeof value === "object" && value.constructor === Object) newObject[property] = clone(value);
        else newObject[property] = value;
      }
    }
    return newObject;
  }
  function cloneSet(set) {
    const newSet = create(null);
    const keys = objectKeys(set);
    let l3 = keys.length;
    while (l3--) newSet[keys[l3]] = set[keys[l3]];
    return newSet;
  }
  function stringifyValue(value) {
    switch (typeof value) {
      case "string":
        return value;
      case "number":
        return numberToString(value);
      case "boolean":
        return booleanToString(value);
      case "bigint":
        return bigintToString ? bigintToString(value) : "0";
      case "symbol":
        return symbolToString ? symbolToString(value) : "Symbol()";
      case "undefined":
        return objectToString(value);
      case "function":
      case "object": {
        if (value === null) return objectToString(value);
        const valueAsRecord = value;
        const valueToString = lookupGetter(valueAsRecord, "toString");
        if (typeof valueToString === "function") {
          const stringified = valueToString(valueAsRecord);
          return typeof stringified === "string" ? stringified : objectToString(stringified);
        }
        return objectToString(value);
      }
      default:
        return objectToString(value);
    }
  }
  function lookupGetter(object, prop) {
    while (object !== null) {
      const desc = getOwnPropertyDescriptor(object, prop);
      if (desc) {
        if (desc.get) return unapply(desc.get);
        if (typeof desc.value === "function") return unapply(desc.value);
      }
      object = getPrototypeOf(object);
    }
    function fallbackValue() {
      return null;
    }
    return fallbackValue;
  }
  function lookupAccessor(object, prop) {
    while (object !== null) {
      const desc = getOwnPropertyDescriptor(object, prop);
      if (desc) return desc.get ? unapply(desc.get) : null;
      object = getPrototypeOf(object);
    }
    return null;
  }
  function isRegex(value) {
    if (!value) return false;
    try {
      regExpTest(value, "");
      return true;
    } catch (_unused) {
      return false;
    }
  }
  var html$1 = freeze([
    "a",
    "abbr",
    "acronym",
    "address",
    "area",
    "article",
    "aside",
    "audio",
    "b",
    "bdi",
    "bdo",
    "big",
    "blink",
    "blockquote",
    "body",
    "br",
    "button",
    "canvas",
    "caption",
    "center",
    "cite",
    "code",
    "col",
    "colgroup",
    "content",
    "data",
    "datalist",
    "dd",
    "decorator",
    "del",
    "details",
    "dfn",
    "dialog",
    "dir",
    "div",
    "dl",
    "dt",
    "element",
    "em",
    "fieldset",
    "figcaption",
    "figure",
    "font",
    "footer",
    "form",
    "h1",
    "h2",
    "h3",
    "h4",
    "h5",
    "h6",
    "head",
    "header",
    "hgroup",
    "hr",
    "html",
    "i",
    "img",
    "input",
    "ins",
    "kbd",
    "label",
    "legend",
    "li",
    "main",
    "map",
    "mark",
    "marquee",
    "menu",
    "menuitem",
    "meter",
    "nav",
    "nobr",
    "ol",
    "optgroup",
    "option",
    "output",
    "p",
    "picture",
    "pre",
    "progress",
    "q",
    "rp",
    "rt",
    "ruby",
    "s",
    "samp",
    "search",
    "section",
    "select",
    "shadow",
    "slot",
    "small",
    "source",
    "spacer",
    "span",
    "strike",
    "strong",
    "style",
    "sub",
    "summary",
    "sup",
    "table",
    "tbody",
    "td",
    "template",
    "textarea",
    "tfoot",
    "th",
    "thead",
    "time",
    "tr",
    "track",
    "tt",
    "u",
    "ul",
    "var",
    "video",
    "wbr"
  ]);
  var svg$1 = freeze([
    "svg",
    "a",
    "altglyph",
    "altglyphdef",
    "altglyphitem",
    "animatecolor",
    "animatemotion",
    "animatetransform",
    "circle",
    "clippath",
    "defs",
    "desc",
    "ellipse",
    "filter",
    "font",
    "g",
    "glyph",
    "glyphref",
    "hkern",
    "image",
    "line",
    "lineargradient",
    "marker",
    "mask",
    "metadata",
    "mpath",
    "path",
    "pattern",
    "polygon",
    "polyline",
    "radialgradient",
    "rect",
    "stop",
    "style",
    "switch",
    "symbol",
    "text",
    "textpath",
    "title",
    "tref",
    "tspan",
    "view",
    "vkern"
  ]);
  var svgFilters = freeze([
    "feBlend",
    "feColorMatrix",
    "feComponentTransfer",
    "feComposite",
    "feConvolveMatrix",
    "feDiffuseLighting",
    "feDisplacementMap",
    "feDistantLight",
    "feDropShadow",
    "feFlood",
    "feFuncA",
    "feFuncB",
    "feFuncG",
    "feFuncR",
    "feGaussianBlur",
    "feImage",
    "feMerge",
    "feMergeNode",
    "feMorphology",
    "feOffset",
    "fePointLight",
    "feSpecularLighting",
    "feSpotLight",
    "feTile",
    "feTurbulence"
  ]);
  var svgDisallowed = freeze([
    "animate",
    "color-profile",
    "cursor",
    "discard",
    "font-face",
    "font-face-format",
    "font-face-name",
    "font-face-src",
    "font-face-uri",
    "foreignobject",
    "hatch",
    "hatchpath",
    "mesh",
    "meshgradient",
    "meshpatch",
    "meshrow",
    "missing-glyph",
    "script",
    "set",
    "solidcolor",
    "unknown",
    "use"
  ]);
  var mathMl$1 = freeze([
    "math",
    "menclose",
    "merror",
    "mfenced",
    "mfrac",
    "mglyph",
    "mi",
    "mlabeledtr",
    "mmultiscripts",
    "mn",
    "mo",
    "mover",
    "mpadded",
    "mphantom",
    "mroot",
    "mrow",
    "ms",
    "mspace",
    "msqrt",
    "mstyle",
    "msub",
    "msup",
    "msubsup",
    "mtable",
    "mtd",
    "mtext",
    "mtr",
    "munder",
    "munderover",
    "mprescripts"
  ]);
  var mathMlDisallowed = freeze([
    "maction",
    "maligngroup",
    "malignmark",
    "mlongdiv",
    "mscarries",
    "mscarry",
    "msgroup",
    "mstack",
    "msline",
    "msrow",
    "semantics",
    "annotation",
    "annotation-xml",
    "mprescripts",
    "none"
  ]);
  var text = freeze(["#text"]);
  var html = freeze([
    "accept",
    "action",
    "align",
    "alt",
    "autocapitalize",
    "autocomplete",
    "autopictureinpicture",
    "autoplay",
    "background",
    "bgcolor",
    "border",
    "capture",
    "cellpadding",
    "cellspacing",
    "checked",
    "cite",
    "class",
    "clear",
    "color",
    "cols",
    "colspan",
    "command",
    "commandfor",
    "controls",
    "controlslist",
    "coords",
    "crossorigin",
    "datetime",
    "decoding",
    "default",
    "dir",
    "disabled",
    "disablepictureinpicture",
    "disableremoteplayback",
    "download",
    "draggable",
    "enctype",
    "enterkeyhint",
    "exportparts",
    "face",
    "for",
    "headers",
    "height",
    "hidden",
    "high",
    "href",
    "hreflang",
    "id",
    "inert",
    "inputmode",
    "integrity",
    "ismap",
    "kind",
    "label",
    "lang",
    "list",
    "loading",
    "loop",
    "low",
    "max",
    "maxlength",
    "media",
    "method",
    "min",
    "minlength",
    "multiple",
    "muted",
    "name",
    "nonce",
    "noshade",
    "novalidate",
    "nowrap",
    "open",
    "optimum",
    "part",
    "pattern",
    "placeholder",
    "playsinline",
    "popover",
    "popovertarget",
    "popovertargetaction",
    "poster",
    "preload",
    "pubdate",
    "radiogroup",
    "readonly",
    "rel",
    "required",
    "rev",
    "reversed",
    "role",
    "rows",
    "rowspan",
    "spellcheck",
    "scope",
    "selected",
    "shape",
    "size",
    "sizes",
    "slot",
    "span",
    "srclang",
    "start",
    "src",
    "srcset",
    "step",
    "style",
    "summary",
    "tabindex",
    "title",
    "translate",
    "type",
    "usemap",
    "valign",
    "value",
    "width",
    "wrap",
    "xmlns"
  ]);
  var svg = freeze([
    "accent-height",
    "accumulate",
    "additive",
    "alignment-baseline",
    "amplitude",
    "ascent",
    "attributename",
    "attributetype",
    "azimuth",
    "basefrequency",
    "baseline-shift",
    "begin",
    "bias",
    "by",
    "class",
    "clip",
    "clippathunits",
    "clip-path",
    "clip-rule",
    "color",
    "color-interpolation",
    "color-interpolation-filters",
    "color-profile",
    "color-rendering",
    "cx",
    "cy",
    "d",
    "dx",
    "dy",
    "diffuseconstant",
    "direction",
    "display",
    "divisor",
    "dominant-baseline",
    "dur",
    "edgemode",
    "elevation",
    "end",
    "exponent",
    "fill",
    "fill-opacity",
    "fill-rule",
    "filter",
    "filterunits",
    "flood-color",
    "flood-opacity",
    "font-family",
    "font-size",
    "font-size-adjust",
    "font-stretch",
    "font-style",
    "font-variant",
    "font-weight",
    "fx",
    "fy",
    "g1",
    "g2",
    "glyph-name",
    "glyphref",
    "gradientunits",
    "gradienttransform",
    "height",
    "href",
    "id",
    "image-rendering",
    "in",
    "in2",
    "intercept",
    "k",
    "k1",
    "k2",
    "k3",
    "k4",
    "kerning",
    "keypoints",
    "keysplines",
    "keytimes",
    "lang",
    "lengthadjust",
    "letter-spacing",
    "kernelmatrix",
    "kernelunitlength",
    "lighting-color",
    "local",
    "marker-end",
    "marker-mid",
    "marker-start",
    "markerheight",
    "markerunits",
    "markerwidth",
    "maskcontentunits",
    "maskunits",
    "max",
    "mask",
    "mask-type",
    "media",
    "method",
    "mode",
    "min",
    "name",
    "numoctaves",
    "offset",
    "operator",
    "opacity",
    "order",
    "orient",
    "orientation",
    "origin",
    "overflow",
    "paint-order",
    "path",
    "pathlength",
    "patterncontentunits",
    "patterntransform",
    "patternunits",
    "pointer-events",
    "points",
    "preservealpha",
    "preserveaspectratio",
    "primitiveunits",
    "r",
    "rx",
    "ry",
    "radius",
    "refx",
    "refy",
    "repeatcount",
    "repeatdur",
    "restart",
    "result",
    "rotate",
    "scale",
    "seed",
    "shape-rendering",
    "slope",
    "specularconstant",
    "specularexponent",
    "spreadmethod",
    "startoffset",
    "stddeviation",
    "stitchtiles",
    "stop-color",
    "stop-opacity",
    "stroke-dasharray",
    "stroke-dashoffset",
    "stroke-linecap",
    "stroke-linejoin",
    "stroke-miterlimit",
    "stroke-opacity",
    "stroke",
    "stroke-width",
    "style",
    "surfacescale",
    "systemlanguage",
    "tabindex",
    "tablevalues",
    "targetx",
    "targety",
    "transform",
    "transform-origin",
    "text-anchor",
    "text-decoration",
    "text-orientation",
    "text-rendering",
    "textlength",
    "type",
    "u1",
    "u2",
    "unicode",
    "values",
    "vector-effect",
    "viewbox",
    "visibility",
    "version",
    "vert-adv-y",
    "vert-origin-x",
    "vert-origin-y",
    "width",
    "word-spacing",
    "wrap",
    "writing-mode",
    "xchannelselector",
    "ychannelselector",
    "x",
    "x1",
    "x2",
    "xmlns",
    "y",
    "y1",
    "y2",
    "z",
    "zoomandpan"
  ]);
  var mathMl = freeze([
    "accent",
    "accentunder",
    "align",
    "bevelled",
    "close",
    "columnalign",
    "columnlines",
    "columnspacing",
    "columnspan",
    "denomalign",
    "depth",
    "dir",
    "display",
    "displaystyle",
    "encoding",
    "fence",
    "frame",
    "height",
    "href",
    "id",
    "largeop",
    "length",
    "linethickness",
    "lquote",
    "lspace",
    "mathbackground",
    "mathcolor",
    "mathsize",
    "mathvariant",
    "maxsize",
    "minsize",
    "movablelimits",
    "notation",
    "numalign",
    "open",
    "rowalign",
    "rowlines",
    "rowspacing",
    "rowspan",
    "rspace",
    "rquote",
    "scriptlevel",
    "scriptminsize",
    "scriptsizemultiplier",
    "selection",
    "separator",
    "separators",
    "stretchy",
    "subscriptshift",
    "supscriptshift",
    "symmetric",
    "voffset",
    "width",
    "xmlns"
  ]);
  var xml = freeze([
    "xlink:href",
    "xml:id",
    "xlink:title",
    "xml:space",
    "xmlns:xlink"
  ]);
  var MUSTACHE_EXPR = seal(/{{[\w\W]*|^[\w\W]*}}/g);
  var ERB_EXPR = seal(/<%[\w\W]*|^[\w\W]*%>/g);
  var TMPLIT_EXPR = seal(/\${[\w\W]*/g);
  var TMPL_MARKER = seal(/{{|}}|\${|<%|%>/);
  var NON_WHITESPACE = seal(/[^\t\n\f\r ]/);
  var NUL = seal(/\u0000/g);
  var DATA_ATTR = seal(/^data-[\-\w.\u00B7-\uFFFF]+$/);
  var ARIA_ATTR = seal(/^aria-[\-\w]+$/);
  var IS_ALLOWED_URI = seal(/^(?:(?:(?:f|ht)tps?|mailto|tel|callto|sms|cid|xmpp|matrix):|[^a-z]|[a-z+.\-]+(?:[^a-z+.\-:]|$))/i);
  var IS_SCRIPT_OR_DATA = seal(/^(?:\w+script|data):/i);
  var ATTR_WHITESPACE = seal(/[\u0000-\u0020\u00A0\u1680\u180E\u2000-\u2029\u205F\u3000]/g);
  var DOCTYPE_NAME = seal(/^html$/i);
  var CUSTOM_ELEMENT = seal(/^[a-z][.\w]*(-[.\w]+)+$/i);
  var ELEMENT_MARKUP_PROBE = seal(/<[/\w!]/g);
  var COMMENT_MARKUP_PROBE = seal(/<[/\w]/g);
  var COMMENT_UNSAFE = seal(/<[/\w]|^-?>|--!?>|<!-$/g);
  var FALLBACK_TAG_CLOSE = seal(/<\/no(script|embed|frames)/i);
  var SELF_CLOSING_TAG = seal(/\/>/i);
  var ATTR_VALUE_BREAKOUT = seal(/((--!?|])>)|<\/(style|script|title|xmp|textarea|noscript|iframe|noembed|noframes)/i);
  var LEADING_WHITESPACE = seal(/^[\r\n\t ]+/);
  var NODE_TYPE = {
    element: 1,
    text: 3,
    processingInstruction: 7,
    comment: 8,
    document: 9,
    documentFragment: 11
  };
  var LITERAL_TEXT_ELEMENTS = freeze(addToSet({}, [
    "style",
    "script",
    "xmp",
    "iframe",
    "noembed",
    "noframes",
    "plaintext",
    "noscript"
  ]));
  var ESCAPABLE_TEXT_ELEMENTS = freeze(addToSet({}, ["textarea", "title"]));
  var VOID_ELEMENTS = freeze(addToSet({}, [
    "area",
    "base",
    "basefont",
    "bgsound",
    "br",
    "col",
    "embed",
    "frame",
    "hr",
    "img",
    "input",
    "keygen",
    "link",
    "meta",
    "param",
    "source",
    "track",
    "wbr"
  ]));
  var getGlobal = function getGlobal2() {
    return typeof window === "undefined" ? null : window;
  };
  var _createTrustedTypesPolicy = function _createTrustedTypesPolicy2(trustedTypes, purifyHostElement) {
    if (typeof trustedTypes !== "object" || typeof trustedTypes.createPolicy !== "function") return null;
    let suffix = null;
    const ATTR_NAME = "data-tt-policy-suffix";
    if (purifyHostElement && purifyHostElement.hasAttribute(ATTR_NAME)) suffix = purifyHostElement.getAttribute(ATTR_NAME);
    const policyName = "dompurify" + (suffix ? "#" + suffix : "");
    try {
      return trustedTypes.createPolicy(policyName, {
        createHTML(html2) {
          return html2;
        },
        createScriptURL(scriptUrl) {
          return scriptUrl;
        }
      });
    } catch (_) {
      console.warn("TrustedTypes policy " + policyName + " could not be created.");
      return null;
    }
  };
  var _createHooksMap = function _createHooksMap2() {
    return {
      afterSanitizeAttributes: [],
      afterSanitizeElements: [],
      afterSanitizeShadowDOM: [],
      beforeSanitizeAttributes: [],
      beforeSanitizeElements: [],
      beforeSanitizeShadowDOM: [],
      uponSanitizeAttribute: [],
      uponSanitizeElement: [],
      uponSanitizeShadowNode: []
    };
  };
  var _resolveSetOption = function _resolveSetOption2(cfg, key, fallback, options) {
    return objectHasOwnProperty(cfg, key) && arrayIsArray(cfg[key]) ? addToSet(options.base ? cloneSet(options.base) : {}, cfg[key], options.transform) : fallback;
  };
  var _resolveObjectOption = function _resolveObjectOption2(cfg, key, fallback) {
    const value = objectHasOwnProperty(cfg, key) ? cfg[key] : void 0;
    return value && typeof value === "object" ? clone(value) : fallback;
  };
  function createDOMPurify() {
    let window2 = arguments.length > 0 && arguments[0] !== void 0 ? arguments[0] : getGlobal();
    const DOMPurify = (root2) => createDOMPurify(root2);
    DOMPurify.version = "3.5.1";
    DOMPurify.removed = [];
    if (!window2 || !window2.document || window2.document.nodeType !== NODE_TYPE.document || !window2.Element) {
      DOMPurify.isSupported = false;
      return DOMPurify;
    }
    let document2 = window2.document;
    const originalDocument = document2;
    const currentScript = originalDocument.currentScript;
    const HTMLTemplateElement = window2.HTMLTemplateElement, Node2 = window2.Node, Element2 = window2.Element, NodeFilter = window2.NodeFilter, DOMParser = window2.DOMParser, MutationObserver2 = window2.MutationObserver, trustedTypes = window2.trustedTypes;
    const ElementPrototype = Element2.prototype;
    const remove = lookupGetter(ElementPrototype, "remove");
    const removeChild = lookupGetter(ElementPrototype, "removeChild");
    const removeAttributeNode = lookupGetter(ElementPrototype, "removeAttributeNode");
    const getNextSibling = lookupGetter(ElementPrototype, "nextSibling");
    const getChildNodes = lookupGetter(ElementPrototype, "childNodes");
    const getParentNode = lookupGetter(ElementPrototype, "parentNode");
    const getShadowRoot = lookupGetter(ElementPrototype, "shadowRoot");
    const getAttributes = lookupGetter(ElementPrototype, "attributes");
    const getNodeType = Node2 && Node2.prototype ? lookupGetter(Node2.prototype, "nodeType") : null;
    const getNodeName = Node2 && Node2.prototype ? lookupGetter(Node2.prototype, "nodeName") : null;
    const getOwnerDocument = Node2 && Node2.prototype ? lookupGetter(Node2.prototype, "ownerDocument") : null;
    const _readNodeType = function _readNodeType2(node) {
      return getNodeType ? getNodeType(node) : node.nodeType;
    };
    const _readNodeName = function _readNodeName2(node) {
      return getNodeName ? getNodeName(node) : node.nodeName;
    };
    const getNamespaceURI = lookupAccessor(ElementPrototype, "namespaceURI");
    const _readNamespaceURI = function _readNamespaceURI2(element) {
      return getNamespaceURI ? getNamespaceURI(element) : element.namespaceURI;
    };
    const _readAttributes = function _readAttributes2(node) {
      return _readNodeType(node) === NODE_TYPE.element ? getAttributes(node) : null;
    };
    if (typeof HTMLTemplateElement === "function") {
      const template = document2.createElement("template");
      if (template.content && template.content.ownerDocument) document2 = template.content.ownerDocument;
    }
    let trustedTypesPolicy;
    let emptyHTML = "";
    let defaultTrustedTypesPolicy;
    let defaultTrustedTypesPolicyResolved = false;
    let IN_TRUSTED_TYPES_POLICY = 0;
    const _assertNotInTrustedTypesPolicy = function _assertNotInTrustedTypesPolicy2() {
      if (IN_TRUSTED_TYPES_POLICY > 0) throw typeErrorCreate('A configured TRUSTED_TYPES_POLICY callback (createHTML or createScriptURL) must not call DOMPurify.sanitize, as that causes infinite recursion. Do not pass a policy whose callbacks wrap DOMPurify as TRUSTED_TYPES_POLICY; see the "DOMPurify and Trusted Types" section of the README.');
    };
    const _createTrustedHTML = function _createTrustedHTML2(html2) {
      _assertNotInTrustedTypesPolicy();
      IN_TRUSTED_TYPES_POLICY++;
      try {
        return trustedTypesPolicy.createHTML(html2);
      } finally {
        IN_TRUSTED_TYPES_POLICY--;
      }
    };
    const _signOutput = function _signOutput2(html2) {
      return trustedTypesPolicy && RETURN_TRUSTED_TYPE ? _createTrustedHTML(html2) : html2;
    };
    const _createTrustedScriptURL = function _createTrustedScriptURL2(scriptUrl) {
      _assertNotInTrustedTypesPolicy();
      IN_TRUSTED_TYPES_POLICY++;
      try {
        return trustedTypesPolicy.createScriptURL(scriptUrl);
      } finally {
        IN_TRUSTED_TYPES_POLICY--;
      }
    };
    const _getDefaultTrustedTypesPolicy = function _getDefaultTrustedTypesPolicy2() {
      if (!defaultTrustedTypesPolicyResolved) {
        defaultTrustedTypesPolicy = _createTrustedTypesPolicy(trustedTypes, currentScript);
        defaultTrustedTypesPolicyResolved = true;
      }
      return defaultTrustedTypesPolicy;
    };
    const _document = document2, implementation = _document.implementation, createNodeIterator = _document.createNodeIterator, createDocumentFragment = _document.createDocumentFragment, getElementsByTagName = _document.getElementsByTagName;
    const importNode = originalDocument.importNode;
    let hooks = _createHooksMap();
    DOMPurify.isSupported = typeof entries === "function" && typeof getParentNode === "function" && implementation && implementation.createHTMLDocument !== void 0;
    const MUSTACHE_EXPR$1 = MUSTACHE_EXPR, ERB_EXPR$1 = ERB_EXPR, TMPLIT_EXPR$1 = TMPLIT_EXPR, DATA_ATTR$1 = DATA_ATTR, ARIA_ATTR$1 = ARIA_ATTR, IS_SCRIPT_OR_DATA$1 = IS_SCRIPT_OR_DATA, ATTR_WHITESPACE$1 = ATTR_WHITESPACE, CUSTOM_ELEMENT$1 = CUSTOM_ELEMENT;
    let IS_ALLOWED_URI$1 = IS_ALLOWED_URI;
    let ALLOWED_TAGS = null;
    const DEFAULT_ALLOWED_TAGS = addToSet({}, [
      ...html$1,
      ...svg$1,
      ...svgFilters,
      ...mathMl$1,
      ...text
    ]);
    let ALLOWED_ATTR = null;
    const DEFAULT_ALLOWED_ATTR = addToSet({}, [
      ...html,
      ...svg,
      ...mathMl,
      ...xml
    ]);
    let CUSTOM_ELEMENT_HANDLING = null;
    let FORBID_TAGS = null;
    let FORBID_ATTR = null;
    const EXTRA_ELEMENT_HANDLING = Object.seal(create(null, {
      tagCheck: {
        writable: true,
        configurable: false,
        enumerable: true,
        value: null
      },
      attributeCheck: {
        writable: true,
        configurable: false,
        enumerable: true,
        value: null
      }
    }));
    let ALLOW_ARIA_ATTR = true;
    let ALLOW_DATA_ATTR = true;
    let ALLOW_UNKNOWN_PROTOCOLS = false;
    let ALLOW_SELF_CLOSE_IN_ATTR = true;
    let SAFE_FOR_TEMPLATES = false;
    let SAFE_FOR_XML = true;
    let WHOLE_DOCUMENT = false;
    let SET_CONFIG = false;
    let SET_CONFIG_ALLOWED_TAGS = null;
    let SET_CONFIG_ALLOWED_ATTR = null;
    let FORCE_BODY = false;
    let RETURN_DOM = false;
    let RETURN_DOM_FRAGMENT = false;
    let RETURN_TRUSTED_TYPE = false;
    let SANITIZE_DOM = true;
    let SANITIZE_NAMED_PROPS = false;
    const SANITIZE_NAMED_PROPS_PREFIX = "user-content-";
    let KEEP_CONTENT = true;
    let IN_PLACE = false;
    let IN_PLACE_VISITED = null;
    let IN_PLACE_RETURNS = null;
    let USE_PROFILES = false;
    let FORBID_CONTENTS = null;
    const DEFAULT_FORBID_CONTENTS = addToSet({}, [
      "annotation-xml",
      "audio",
      "colgroup",
      "desc",
      "foreignobject",
      "head",
      "iframe",
      "math",
      "mi",
      "mn",
      "mo",
      "ms",
      "mtext",
      "noembed",
      "noframes",
      "noscript",
      "plaintext",
      "script",
      "selectedcontent",
      "style",
      "svg",
      "template",
      "thead",
      "title",
      "video",
      "xmp"
    ]);
    let DATA_URI_TAGS = null;
    const DEFAULT_DATA_URI_TAGS = addToSet({}, [
      "audio",
      "video",
      "img",
      "source",
      "image",
      "track"
    ]);
    let URI_SAFE_ATTRIBUTES = null;
    const DEFAULT_URI_SAFE_ATTRIBUTES = addToSet({}, [
      "alt",
      "class",
      "for",
      "id",
      "label",
      "name",
      "pattern",
      "placeholder",
      "role",
      "summary",
      "title",
      "value",
      "style",
      "xmlns"
    ]);
    const MATHML_NAMESPACE = "http://www.w3.org/1998/Math/MathML";
    const SVG_NAMESPACE = "http://www.w3.org/2000/svg";
    const HTML_NAMESPACE = "http://www.w3.org/1999/xhtml";
    let NAMESPACE = HTML_NAMESPACE;
    let IS_EMPTY_INPUT = false;
    let ALLOWED_NAMESPACES = null;
    const DEFAULT_ALLOWED_NAMESPACES = addToSet({}, [
      MATHML_NAMESPACE,
      SVG_NAMESPACE,
      HTML_NAMESPACE
    ], stringToString);
    const DEFAULT_MATHML_TEXT_INTEGRATION_POINTS = freeze(addToSet({}, [
      "mi",
      "mo",
      "mn",
      "ms",
      "mtext"
    ]));
    let MATHML_TEXT_INTEGRATION_POINTS = null;
    const DEFAULT_HTML_INTEGRATION_POINTS = freeze(addToSet({}, ["annotation-xml"]));
    let HTML_INTEGRATION_POINTS = null;
    const DEFAULT_CUSTOM_ELEMENT_HANDLING = freeze(create(null));
    const COMMON_SVG_AND_HTML_ELEMENTS = addToSet({}, [
      "title",
      "style",
      "font",
      "a",
      "script"
    ]);
    let PARSER_MEDIA_TYPE = null;
    const SUPPORTED_PARSER_MEDIA_TYPES = ["application/xhtml+xml", "text/html"];
    const DEFAULT_PARSER_MEDIA_TYPE = "text/html";
    let transformCaseFunc = null;
    let CONFIG = null;
    let ACTIVE_CONFIG = null;
    const formElement = document2.createElement("form");
    const isRegexOrFunction = function isRegexOrFunction2(testValue) {
      return testValue instanceof RegExp || testValue instanceof Function;
    };
    const _parseConfig = function _parseConfig2() {
      let cfg = arguments.length > 0 && arguments[0] !== void 0 ? arguments[0] : {};
      if (!cfg || typeof cfg !== "object") cfg = {};
      cfg = clone(cfg);
      PARSER_MEDIA_TYPE = SUPPORTED_PARSER_MEDIA_TYPES.indexOf(cfg.PARSER_MEDIA_TYPE) === -1 ? DEFAULT_PARSER_MEDIA_TYPE : cfg.PARSER_MEDIA_TYPE;
      transformCaseFunc = PARSER_MEDIA_TYPE === "application/xhtml+xml" ? stringToString : stringToLowerCase;
      ALLOWED_TAGS = _resolveSetOption(cfg, "ALLOWED_TAGS", DEFAULT_ALLOWED_TAGS, { transform: transformCaseFunc });
      ALLOWED_ATTR = _resolveSetOption(cfg, "ALLOWED_ATTR", DEFAULT_ALLOWED_ATTR, { transform: transformCaseFunc });
      ALLOWED_NAMESPACES = _resolveSetOption(cfg, "ALLOWED_NAMESPACES", DEFAULT_ALLOWED_NAMESPACES, { transform: stringToString });
      URI_SAFE_ATTRIBUTES = _resolveSetOption(cfg, "ADD_URI_SAFE_ATTR", DEFAULT_URI_SAFE_ATTRIBUTES, {
        transform: transformCaseFunc,
        base: DEFAULT_URI_SAFE_ATTRIBUTES
      });
      DATA_URI_TAGS = _resolveSetOption(cfg, "ADD_DATA_URI_TAGS", DEFAULT_DATA_URI_TAGS, {
        transform: transformCaseFunc,
        base: DEFAULT_DATA_URI_TAGS
      });
      FORBID_CONTENTS = _resolveSetOption(cfg, "FORBID_CONTENTS", DEFAULT_FORBID_CONTENTS, { transform: transformCaseFunc });
      FORBID_TAGS = _resolveSetOption(cfg, "FORBID_TAGS", create(null), { transform: transformCaseFunc });
      FORBID_ATTR = _resolveSetOption(cfg, "FORBID_ATTR", create(null), { transform: transformCaseFunc });
      USE_PROFILES = objectHasOwnProperty(cfg, "USE_PROFILES") ? cfg.USE_PROFILES && typeof cfg.USE_PROFILES === "object" ? clone(cfg.USE_PROFILES) : cfg.USE_PROFILES : false;
      ALLOW_ARIA_ATTR = cfg.ALLOW_ARIA_ATTR !== false;
      ALLOW_DATA_ATTR = cfg.ALLOW_DATA_ATTR !== false;
      ALLOW_UNKNOWN_PROTOCOLS = cfg.ALLOW_UNKNOWN_PROTOCOLS || false;
      ALLOW_SELF_CLOSE_IN_ATTR = cfg.ALLOW_SELF_CLOSE_IN_ATTR !== false;
      SAFE_FOR_TEMPLATES = cfg.SAFE_FOR_TEMPLATES || false;
      SAFE_FOR_XML = cfg.SAFE_FOR_XML !== false;
      WHOLE_DOCUMENT = cfg.WHOLE_DOCUMENT || false;
      RETURN_DOM = cfg.RETURN_DOM || false;
      RETURN_DOM_FRAGMENT = cfg.RETURN_DOM_FRAGMENT || false;
      RETURN_TRUSTED_TYPE = cfg.RETURN_TRUSTED_TYPE || false;
      FORCE_BODY = cfg.FORCE_BODY || false;
      SANITIZE_DOM = cfg.SANITIZE_DOM !== false;
      SANITIZE_NAMED_PROPS = cfg.SANITIZE_NAMED_PROPS || false;
      KEEP_CONTENT = cfg.KEEP_CONTENT !== false;
      IN_PLACE = cfg.IN_PLACE || false;
      IS_ALLOWED_URI$1 = isRegex(cfg.ALLOWED_URI_REGEXP) ? cfg.ALLOWED_URI_REGEXP : IS_ALLOWED_URI;
      NAMESPACE = typeof cfg.NAMESPACE === "string" ? cfg.NAMESPACE : HTML_NAMESPACE;
      MATHML_TEXT_INTEGRATION_POINTS = _resolveObjectOption(cfg, "MATHML_TEXT_INTEGRATION_POINTS", DEFAULT_MATHML_TEXT_INTEGRATION_POINTS);
      HTML_INTEGRATION_POINTS = _resolveObjectOption(cfg, "HTML_INTEGRATION_POINTS", DEFAULT_HTML_INTEGRATION_POINTS);
      const customElementHandling = _resolveObjectOption(cfg, "CUSTOM_ELEMENT_HANDLING", DEFAULT_CUSTOM_ELEMENT_HANDLING);
      CUSTOM_ELEMENT_HANDLING = create(null);
      if (objectHasOwnProperty(customElementHandling, "tagNameCheck") && isRegexOrFunction(customElementHandling.tagNameCheck)) CUSTOM_ELEMENT_HANDLING.tagNameCheck = customElementHandling.tagNameCheck;
      if (objectHasOwnProperty(customElementHandling, "attributeNameCheck") && isRegexOrFunction(customElementHandling.attributeNameCheck)) CUSTOM_ELEMENT_HANDLING.attributeNameCheck = customElementHandling.attributeNameCheck;
      if (objectHasOwnProperty(customElementHandling, "allowCustomizedBuiltInElements") && typeof customElementHandling.allowCustomizedBuiltInElements === "boolean") CUSTOM_ELEMENT_HANDLING.allowCustomizedBuiltInElements = customElementHandling.allowCustomizedBuiltInElements;
      seal(CUSTOM_ELEMENT_HANDLING);
      if (SAFE_FOR_TEMPLATES) ALLOW_DATA_ATTR = false;
      if (RETURN_DOM_FRAGMENT) RETURN_DOM = true;
      if (USE_PROFILES) {
        if ((objectHasOwnProperty(cfg, "ALLOWED_TAGS") || objectHasOwnProperty(cfg, "ALLOWED_ATTR")) && typeof console !== "undefined" && typeof console.warn === "function") console.warn("DOMPurify: USE_PROFILES overrides ALLOWED_TAGS and ALLOWED_ATTR. Do not use these options together.");
        ALLOWED_TAGS = addToSet({}, text);
        ALLOWED_ATTR = create(null);
        if (USE_PROFILES.html === true) {
          addToSet(ALLOWED_TAGS, html$1);
          addToSet(ALLOWED_ATTR, html);
        }
        if (USE_PROFILES.svg === true) {
          addToSet(ALLOWED_TAGS, svg$1);
          addToSet(ALLOWED_ATTR, svg);
          addToSet(ALLOWED_ATTR, xml);
        }
        if (USE_PROFILES.svgFilters === true) {
          addToSet(ALLOWED_TAGS, svgFilters);
          addToSet(ALLOWED_ATTR, svg);
          addToSet(ALLOWED_ATTR, xml);
        }
        if (USE_PROFILES.mathMl === true) {
          addToSet(ALLOWED_TAGS, mathMl$1);
          addToSet(ALLOWED_ATTR, mathMl);
          addToSet(ALLOWED_ATTR, xml);
        }
      }
      EXTRA_ELEMENT_HANDLING.tagCheck = null;
      EXTRA_ELEMENT_HANDLING.attributeCheck = null;
      if (objectHasOwnProperty(cfg, "ADD_TAGS")) {
        if (typeof cfg.ADD_TAGS === "function") EXTRA_ELEMENT_HANDLING.tagCheck = cfg.ADD_TAGS;
        else if (arrayIsArray(cfg.ADD_TAGS)) {
          if (ALLOWED_TAGS === DEFAULT_ALLOWED_TAGS) ALLOWED_TAGS = cloneSet(ALLOWED_TAGS);
          addToSet(ALLOWED_TAGS, cfg.ADD_TAGS, transformCaseFunc);
        }
      }
      if (objectHasOwnProperty(cfg, "ADD_ATTR")) {
        if (typeof cfg.ADD_ATTR === "function") EXTRA_ELEMENT_HANDLING.attributeCheck = cfg.ADD_ATTR;
        else if (arrayIsArray(cfg.ADD_ATTR)) {
          if (ALLOWED_ATTR === DEFAULT_ALLOWED_ATTR) ALLOWED_ATTR = cloneSet(ALLOWED_ATTR);
          addToSet(ALLOWED_ATTR, cfg.ADD_ATTR, transformCaseFunc);
        }
      }
      if (objectHasOwnProperty(cfg, "ADD_FORBID_CONTENTS") && arrayIsArray(cfg.ADD_FORBID_CONTENTS)) {
        if (FORBID_CONTENTS === DEFAULT_FORBID_CONTENTS) FORBID_CONTENTS = cloneSet(FORBID_CONTENTS);
        addToSet(FORBID_CONTENTS, cfg.ADD_FORBID_CONTENTS, transformCaseFunc);
      }
      if (KEEP_CONTENT) ALLOWED_TAGS["#text"] = true;
      if (WHOLE_DOCUMENT) addToSet(ALLOWED_TAGS, [
        "html",
        "head",
        "body"
      ]);
      if (ALLOWED_TAGS.table) {
        ALLOWED_TAGS.tbody = true;
        delete FORBID_TAGS.tbody;
      }
      if (cfg.TRUSTED_TYPES_POLICY) {
        if (typeof cfg.TRUSTED_TYPES_POLICY.createHTML !== "function") throw typeErrorCreate('TRUSTED_TYPES_POLICY configuration option must provide a "createHTML" hook.');
        if (typeof cfg.TRUSTED_TYPES_POLICY.createScriptURL !== "function") throw typeErrorCreate('TRUSTED_TYPES_POLICY configuration option must provide a "createScriptURL" hook.');
        const previousTrustedTypesPolicy = trustedTypesPolicy;
        trustedTypesPolicy = cfg.TRUSTED_TYPES_POLICY;
        try {
          emptyHTML = _createTrustedHTML("");
        } catch (error) {
          trustedTypesPolicy = previousTrustedTypesPolicy;
          throw error;
        }
      } else if (cfg.TRUSTED_TYPES_POLICY === null) {
        trustedTypesPolicy = void 0;
        emptyHTML = "";
      } else {
        if (trustedTypesPolicy === void 0) trustedTypesPolicy = _getDefaultTrustedTypesPolicy();
        if (trustedTypesPolicy && typeof emptyHTML === "string") emptyHTML = _createTrustedHTML("");
      }
      CONFIG = freeze(cfg);
    };
    const ALL_SVG_TAGS = addToSet({}, [
      ...svg$1,
      ...svgFilters,
      ...svgDisallowed
    ]);
    const ALL_MATHML_TAGS = addToSet({}, [...mathMl$1, ...mathMlDisallowed]);
    const _checkSvgNamespace = function _checkSvgNamespace2(tagName, parentNamespace, parentTagName) {
      if (parentNamespace === HTML_NAMESPACE) return tagName === "svg";
      if (parentNamespace === MATHML_NAMESPACE) return tagName === "svg" && (parentTagName === "annotation-xml" || MATHML_TEXT_INTEGRATION_POINTS[parentTagName]);
      return Boolean(ALL_SVG_TAGS[tagName]);
    };
    const _checkMathMlNamespace = function _checkMathMlNamespace2(tagName, parentNamespace, parentTagName) {
      if (parentNamespace === HTML_NAMESPACE) return tagName === "math";
      if (parentNamespace === SVG_NAMESPACE) return tagName === "math" && HTML_INTEGRATION_POINTS[parentTagName];
      return Boolean(ALL_MATHML_TAGS[tagName]);
    };
    const _checkHtmlNamespace = function _checkHtmlNamespace2(tagName, parentNamespace, parentTagName) {
      if (parentNamespace === SVG_NAMESPACE && !HTML_INTEGRATION_POINTS[parentTagName]) return false;
      if (parentNamespace === MATHML_NAMESPACE && !MATHML_TEXT_INTEGRATION_POINTS[parentTagName]) return false;
      return !ALL_MATHML_TAGS[tagName] && (COMMON_SVG_AND_HTML_ELEMENTS[tagName] || !ALL_SVG_TAGS[tagName]);
    };
    const _checkValidNamespace = function _checkValidNamespace2(element) {
      const elementNamespace = _readNamespaceURI(element);
      const tagName = stringToLowerCase(_readNodeName(element));
      const parentNode = getParentNode(element);
      let parentNamespace = NAMESPACE;
      let parentTagName = "template";
      if (parentNode && _readNodeType(parentNode) === NODE_TYPE.element) {
        parentNamespace = _readNamespaceURI(parentNode);
        parentTagName = stringToLowerCase(_readNodeName(parentNode));
      }
      if (!ALLOWED_NAMESPACES[elementNamespace]) return false;
      if (elementNamespace === SVG_NAMESPACE) return _checkSvgNamespace(tagName, parentNamespace, parentTagName);
      if (elementNamespace === MATHML_NAMESPACE) return _checkMathMlNamespace(tagName, parentNamespace, parentTagName);
      if (elementNamespace === HTML_NAMESPACE) return _checkHtmlNamespace(tagName, parentNamespace, parentTagName);
      return PARSER_MEDIA_TYPE === "application/xhtml+xml";
    };
    const _forceRemove = function _forceRemove2(node) {
      arrayPush(DOMPurify.removed, { element: node });
      _unmarkVisited(node);
      try {
        getParentNode(node).removeChild(node);
      } catch (_) {
        remove(node);
        if (!getParentNode(node)) throw typeErrorCreate("a node selected for removal could not be detached from its tree and cannot be safely returned; refusing to sanitize in place");
      }
    };
    const _stripAttributeNode = function _stripAttributeNode2(element, attribute, name) {
      try {
        removeAttributeNode(element, attribute);
      } catch (_) {
        try {
          element.removeAttribute(name);
        } catch (_2) {
        }
      }
    };
    const _neutralizeRoot = function _neutralizeRoot2(root2) {
      _neutralizeSubtree(root2);
      const childNodes = getChildNodes(root2);
      if (childNodes) arrayForEach(arraySlice(childNodes), (child) => {
        try {
          removeChild(root2, child);
        } catch (_) {
        }
      });
      if (_readNodeType(root2) === NODE_TYPE.element) _stripAttributes(root2, false);
    };
    const _removeAttribute = function _removeAttribute2(name, element, attr) {
      if (!attr) try {
        attr = element.getAttributeNode(name);
      } catch (_) {
        attr = null;
      }
      arrayPush(DOMPurify.removed, {
        attribute: attr || null,
        from: element
      });
      if (attr) _stripAttributeNode(element, attr, name);
      else try {
        element.removeAttribute(name);
      } catch (_) {
      }
      if (name === "is") {
        if (RETURN_DOM || RETURN_DOM_FRAGMENT) try {
          _forceRemove(element);
        } catch (_) {
        }
        else try {
          element.setAttribute(name, "");
        } catch (_) {
        }
      }
    };
    const _stripAttributes = function _stripAttributes2(element, keepAllowed) {
      const attributes = getAttributes(element);
      if (!attributes) return;
      for (let i = attributes.length - 1; i >= 0; --i) {
        const attribute = attributes[i];
        const name = attribute && attribute.name;
        if (typeof name === "string" && !(keepAllowed && ALLOWED_ATTR[transformCaseFunc(name)])) _stripAttributeNode(element, attribute, name);
      }
    };
    const _walkTree = function _walkTree2(root2, visit) {
      let intoShadow = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : false;
      const stack = [root2];
      while (stack.length > 0) {
        const node = stack.pop();
        if (visit(node) === false) continue;
        if (intoShadow && _readNodeType(node) === NODE_TYPE.element) {
          const shadowRoot = getShadowRoot(node);
          if (_isDocumentFragment(shadowRoot)) stack.push(shadowRoot);
        }
        const childNodes = getChildNodes(node);
        if (childNodes) for (let i = childNodes.length - 1; i >= 0; --i) stack.push(childNodes[i]);
      }
    };
    const _neutralizeSubtree = function _neutralizeSubtree2(root2) {
      _walkTree(root2, (node) => {
        if (_readNodeType(node) === NODE_TYPE.element) _stripAttributes(node, true);
      });
    };
    const _collectLiveNodes = function _collectLiveNodes2(root2) {
      const nodes = [];
      _walkTree(root2, (node) => {
        nodes.push(node);
      }, true);
      return nodes;
    };
    const _observeMirrorTargets = function _observeMirrorTargets2(before) {
      let observer = null;
      if (!MutationObserver2) return observer;
      arrayForEach(before, (node) => {
        if (_readNodeType(node) === NODE_TYPE.element && transformCaseFunc(_readNodeName(node)) === "selectedcontent") {
          observer = observer || new MutationObserver2(() => void 0);
          observer.observe(node, { childList: true });
        }
      });
      return observer;
    };
    const _neutralizeMirrorCopies = function _neutralizeMirrorCopies2(observer) {
      arrayForEach(observer.takeRecords(), (record) => {
        arrayForEach(record.addedNodes, _neutralizeSubtree);
        arrayForEach(record.removedNodes, _neutralizeSubtree);
      });
      observer.disconnect();
    };
    const _neutralizeEscapedElements = function _neutralizeEscapedElements2(root2, before) {
      const reachable = setCreate();
      arrayForEach(_collectLiveNodes(root2), (node) => {
        if (_readNodeType(node) === NODE_TYPE.element) setAdd(reachable, node);
      });
      arrayForEach(before, (node) => {
        if (_readNodeType(node) === NODE_TYPE.element && !setHas(reachable, node)) _stripAttributes(node, true);
      });
    };
    const _neutralizeDiscarded = function _neutralizeDiscarded2(root2, before) {
      let rootRemoved = false;
      arrayForEach(DOMPurify.removed, (entry) => {
        if (entry.element) {
          rootRemoved = rootRemoved || entry.element === root2;
          _neutralizeSubtree(entry.element);
        }
      });
      _neutralizeEscapedElements(root2, before);
      return rootRemoved;
    };
    const _failClosed = function _failClosed2(root2, before) {
      _neutralizeRoot(root2);
      _neutralizeDiscarded(root2, before);
    };
    const MAX_UNVISITED_ROUNDS = 8;
    const _sanitizeUnvisitedNodes = function _sanitizeUnvisitedNodes2(root2, before) {
      const visited = IN_PLACE_VISITED;
      let original = null;
      const getOriginal = () => {
        if (!original) {
          original = setCreate();
          arrayForEach(before, (beforeNode) => {
            setAdd(original, beforeNode);
          });
        }
        return original;
      };
      for (let round = 0; ; round++) {
        const live = _collectLiveNodes(root2);
        const containers = [root2];
        let pending = false;
        arrayForEach(live, (node) => {
          if (_readNodeType(node) === NODE_TYPE.documentFragment) arrayPush(containers, node);
          else if (!pending && !setHas(visited, node)) pending = setHas(getOriginal(), node);
        });
        if (!pending) return;
        if (round >= MAX_UNVISITED_ROUNDS) throw typeErrorCreate("the tree kept changing during in-place sanitization; refusing to return it");
        arrayForEach(containers, (container, index) => {
          _sanitizeUnvisitedIn(container, index > 0, root2, getOriginal());
        });
      }
    };
    const _sanitizeUnvisitedIn = function _sanitizeUnvisitedIn2(container, inShadow, root2, original) {
      const iterator = _createNodeIterator(container);
      let node;
      while (node = iterator.nextNode()) {
        if (!setHas(original, node) || setHas(IN_PLACE_VISITED, node)) continue;
        if (inShadow) _executeHooks(hooks.uponSanitizeShadowNode, node, null);
        _sanitizeNode(node, root2);
      }
    };
    const _markVisited = function _markVisited2(node) {
      if (!IN_PLACE_VISITED) return;
      setAdd(IN_PLACE_VISITED, node);
      const returns = mapGet(IN_PLACE_RETURNS, node);
      if (returns === void 0) return;
      if (returns >= MAX_UNVISITED_ROUNDS) throw typeErrorCreate("the tree kept changing during in-place sanitization; refusing to return it");
      mapSet(IN_PLACE_RETURNS, node, returns + 1);
    };
    const _unmarkVisited = function _unmarkVisited2(node) {
      if (!IN_PLACE_VISITED) return;
      setDelete(IN_PLACE_VISITED, node);
      if (mapGet(IN_PLACE_RETURNS, node) === void 0) mapSet(IN_PLACE_RETURNS, node, 0);
    };
    const _isPatchLinkageAttribute = function _isPatchLinkageAttribute2(lcName, lcTag) {
      if (!SAFE_FOR_XML) return false;
      if (lcName === "patchsrc") return true;
      return lcName === "for" && lcTag !== "label" && lcTag !== "output";
    };
    const _neutralizePatchLinkage = function _neutralizePatchLinkage2(root2) {
      if (!SAFE_FOR_XML) return;
      _walkTree(root2, (node) => {
        const nodeType = _readNodeType(node);
        if (nodeType === NODE_TYPE.processingInstruction || nodeType === NODE_TYPE.comment && regExpTest(COMMENT_MARKUP_PROBE, node.data)) {
          try {
            remove(node);
          } catch (_) {
          }
          return false;
        }
        if (nodeType === NODE_TYPE.element) {
          const element = node;
          const lcTag = transformCaseFunc(_readNodeName(node));
          try {
            if (element.hasAttribute && element.hasAttribute("patchsrc")) element.removeAttribute("patchsrc");
            if (element.hasAttribute && element.hasAttribute("for") && _isPatchLinkageAttribute("for", lcTag)) element.removeAttribute("for");
          } catch (_) {
          }
        }
        return true;
      });
    };
    const _initDocument = function _initDocument2(dirty) {
      let doc = null;
      let leadingWhitespace = null;
      if (FORCE_BODY) dirty = "<remove></remove>" + dirty;
      else {
        const matches = stringMatch(dirty, LEADING_WHITESPACE);
        leadingWhitespace = matches && matches[0];
      }
      if (PARSER_MEDIA_TYPE === "application/xhtml+xml" && NAMESPACE === HTML_NAMESPACE) dirty = '<html xmlns="http://www.w3.org/1999/xhtml"><head></head><body>' + dirty + "</body></html>";
      const dirtyPayload = trustedTypesPolicy ? _createTrustedHTML(dirty) : dirty;
      if (NAMESPACE === HTML_NAMESPACE) try {
        doc = new DOMParser().parseFromString(dirtyPayload, PARSER_MEDIA_TYPE);
      } catch (_) {
      }
      if (!doc || !doc.documentElement) {
        doc = implementation.createDocument(NAMESPACE, "template", null);
        try {
          doc.documentElement.innerHTML = IS_EMPTY_INPUT ? emptyHTML : dirtyPayload;
        } catch (_) {
        }
      }
      const body = doc.body || doc.documentElement;
      if (dirty && leadingWhitespace) body.insertBefore(document2.createTextNode(leadingWhitespace), body.childNodes[0] || null);
      if (NAMESPACE === HTML_NAMESPACE) return getElementsByTagName.call(doc, WHOLE_DOCUMENT ? "html" : "body")[0];
      return WHOLE_DOCUMENT ? doc.documentElement : body;
    };
    const _createNodeIterator = function _createNodeIterator2(root2) {
      let characterDataOnly = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : false;
      const doc = getOwnerDocument ? getOwnerDocument(root2) : root2.ownerDocument;
      return createNodeIterator.call(doc || root2, root2, (characterDataOnly ? 0 : NodeFilter.SHOW_ELEMENT) | NodeFilter.SHOW_COMMENT | NodeFilter.SHOW_TEXT | NodeFilter.SHOW_PROCESSING_INSTRUCTION | NodeFilter.SHOW_CDATA_SECTION, null);
    };
    const _stripTemplateExpressions = function _stripTemplateExpressions2(value) {
      value = stringReplace(value, MUSTACHE_EXPR$1, " ");
      value = stringReplace(value, ERB_EXPR$1, " ");
      value = stringReplace(value, TMPLIT_EXPR$1, " ");
      return value;
    };
    const _scrubTemplateExpressions2 = function _scrubTemplateExpressions(node) {
      var _node$querySelectorAl;
      _scrubOwnCharacterData(node);
      const templates = (_node$querySelectorAl = node.querySelectorAll) === null || _node$querySelectorAl === void 0 ? void 0 : _node$querySelectorAl.call(node, "template");
      if (templates) arrayForEach(templates, (tmpl) => {
        if (_isDocumentFragment(tmpl.content)) _scrubTemplateExpressions2(tmpl.content);
      });
    };
    const TABLE_STRUCTURE = "table,tbody,thead,tfoot,tr,colgroup";
    const TABLE_CONTENT = addToSet({}, [
      "caption",
      "colgroup",
      "col",
      "thead",
      "tbody",
      "tfoot",
      "tr",
      "td",
      "th",
      "style",
      "script",
      "template"
    ]);
    const _fosterTableContent = function _fosterTableContent2(root2) {
      var _root$querySelectorAl;
      if (PARSER_MEDIA_TYPE === "application/xhtml+xml") return;
      const structures = (_root$querySelectorAl = root2.querySelectorAll) === null || _root$querySelectorAl === void 0 ? void 0 : _root$querySelectorAl.call(root2, TABLE_STRUCTURE);
      if (!structures || structures.length === 0) return;
      arrayForEach(structures, (structure) => {
        arrayForEach(arraySlice(getChildNodes(structure)), (child) => {
          const nodeType = _readNodeType(child);
          if (!(nodeType === NODE_TYPE.text ? regExpTest(NON_WHITESPACE, child.data) : nodeType === NODE_TYPE.element && !TABLE_CONTENT[stringToLowerCase(_readNodeName(child))])) return;
          let table = structure;
          while (table && stringToLowerCase(_readNodeName(table)) !== "table") table = table === root2 ? null : getParentNode(table);
          const tableParent = table && table !== root2 ? getParentNode(table) : null;
          if (tableParent) try {
            tableParent.insertBefore(child, table);
          } catch (_) {
          }
        });
      });
    };
    const _scrubOwnCharacterData = function _scrubOwnCharacterData2(node) {
      _fosterTableContent(node);
      node.normalize();
      const walker = _createNodeIterator(node, true);
      let previousText = null;
      let currentNode = walker.nextNode();
      while (currentNode) {
        let data = currentNode.data;
        if (regExpTest(NUL, data)) {
          data = stringReplace(data, NUL, "");
          currentNode.data = data;
        }
        if (regExpTest(TMPL_MARKER, data)) {
          data = _stripTemplateExpressions(data);
          currentNode.data = data;
        }
        if (data && _readNodeType(currentNode) === NODE_TYPE.text) {
          if (previousText) {
            const tail = previousText.data;
            const boundary = tail[tail.length - 1] + data[0];
            if (regExpTest(TMPL_MARKER, boundary)) previousText.data = _stripTemplateExpressions(tail + data[0]);
          }
          previousText = currentNode;
        }
        currentNode = walker.nextNode();
      }
    };
    const _isClobbered = function _isClobbered2(element) {
      const realTagName = getNodeName ? getNodeName(element) : null;
      if (typeof realTagName !== "string") return false;
      if (transformCaseFunc(realTagName) !== "form") return false;
      return typeof element.nodeName !== "string" || typeof element.textContent !== "string" || typeof element.removeChild !== "function" || element.attributes !== getAttributes(element) || typeof element.removeAttribute !== "function" || typeof element.removeAttributeNode !== "function" || typeof element.getAttributeNode !== "function" || typeof element.setAttribute !== "function" || typeof element.namespaceURI !== "string" || typeof element.insertBefore !== "function" || typeof element.hasChildNodes !== "function" || element.nodeType !== getNodeType(element) || element.childNodes !== getChildNodes(element);
    };
    const _nodeTypeOf = function _nodeTypeOf2(value) {
      if (!getNodeType || typeof value !== "object" || value === null) return null;
      try {
        const nodeType = getNodeType(value);
        return typeof nodeType === "number" ? nodeType : null;
      } catch (_) {
        return null;
      }
    };
    const _isDocumentFragment = function _isDocumentFragment2(value) {
      return _nodeTypeOf(value) === NODE_TYPE.documentFragment;
    };
    const _isNode = function _isNode2(value) {
      return _nodeTypeOf(value) !== null;
    };
    function _executeHooks(hooks2, currentNode, data) {
      if (hooks2.length === 0) return;
      arrayForEach(hooks2, (hook) => {
        hook.call(DOMPurify, currentNode, data, CONFIG);
      });
    }
    const _isMalformedElement = function _isMalformedElement2(currentNode, tagName) {
      const isVoid = Boolean(VOID_ELEMENTS[tagName]);
      const literal = Boolean(LITERAL_TEXT_ELEMENTS[tagName]);
      if (!isVoid && !literal && !ESCAPABLE_TEXT_ELEMENTS[tagName]) return false;
      if (_readNamespaceURI(currentNode) !== HTML_NAMESPACE) return false;
      if (isVoid) return currentNode.hasChildNodes();
      if (_isNode(currentNode.firstElementChild)) return true;
      return literal && typeof currentNode.textContent === "string" && regExpTest(ELEMENT_MARKUP_PROBE, currentNode.textContent);
    };
    const _isUnsafeNode = function _isUnsafeNode2(currentNode, tagName, nodeType, root2) {
      if (SAFE_FOR_XML && nodeType === NODE_TYPE.element && !(tagName === "body" && getParentNode(currentNode) === root2) && currentNode.hasChildNodes() && !_isNode(currentNode.firstElementChild) && regExpTest(ELEMENT_MARKUP_PROBE, currentNode.textContent) && regExpTest(ELEMENT_MARKUP_PROBE, currentNode.innerHTML)) return true;
      if (SAFE_FOR_XML && nodeType === NODE_TYPE.element && _isMalformedElement(currentNode, tagName)) return true;
      if (nodeType === NODE_TYPE.processingInstruction) return true;
      if (SAFE_FOR_XML && nodeType === NODE_TYPE.comment && regExpTest(COMMENT_UNSAFE, currentNode.data)) return true;
      return false;
    };
    const _matchesNameCheck = function _matchesNameCheck2(check, name) {
      if (check instanceof RegExp) return regExpTest(check, name);
      if (check instanceof Function) {
        for (var _len = arguments.length, args = new Array(_len > 2 ? _len - 2 : 0), _key = 2; _key < _len; _key++) args[_key - 2] = arguments[_key];
        return Boolean(check(name, ...args));
      }
      return false;
    };
    const _sanitizeDisallowedNode = function _sanitizeDisallowedNode2(currentNode, tagName, root2) {
      if (!FORBID_TAGS[tagName] && _isBasicCustomElement(tagName) && _matchesNameCheck(CUSTOM_ELEMENT_HANDLING.tagNameCheck, tagName)) return false;
      if (KEEP_CONTENT && !FORBID_CONTENTS[tagName] && !FORBID_CONTENTS[stringToLowerCase(tagName)]) {
        const parentNode = getParentNode(currentNode);
        const childNodes = getChildNodes(currentNode);
        if (childNodes && parentNode && currentNode !== root2) {
          const childCount = childNodes.length;
          for (let i = childCount - 1; i >= 0; --i) parentNode.insertBefore(childNodes[i], getNextSibling(currentNode));
        }
      }
      _forceRemove(currentNode);
      return true;
    };
    const _forkSharedAllowlist = function _forkSharedAllowlist2(hookList, set, defaultSet, setConfigSet) {
      if (hookList.length === 0) return set;
      return set === defaultSet || set === setConfigSet ? cloneSet(set) : set;
    };
    const _handleHookDetachedNode = function _handleHookDetachedNode2(currentNode, root2) {
      if (currentNode === root2 || getParentNode(currentNode) !== null) return false;
      if (IN_PLACE) _neutralizeSubtree(currentNode);
      _unmarkVisited(currentNode);
      return true;
    };
    const _sanitizeElements = function _sanitizeElements2(currentNode, root2) {
      _markVisited(currentNode);
      _executeHooks(hooks.beforeSanitizeElements, currentNode, null);
      if (_handleHookDetachedNode(currentNode, root2)) return true;
      if (_isClobbered(currentNode)) {
        _forceRemove(currentNode);
        return true;
      }
      const tagName = transformCaseFunc(_readNodeName(currentNode));
      const nodeType = _readNodeType(currentNode);
      ALLOWED_TAGS = _forkSharedAllowlist(hooks.uponSanitizeElement, ALLOWED_TAGS, DEFAULT_ALLOWED_TAGS, SET_CONFIG_ALLOWED_TAGS);
      _executeHooks(hooks.uponSanitizeElement, currentNode, {
        tagName,
        allowedTags: ALLOWED_TAGS
      });
      if (_handleHookDetachedNode(currentNode, root2)) return true;
      if (_isUnsafeNode(currentNode, tagName, nodeType, root2)) {
        _forceRemove(currentNode);
        return true;
      }
      if ((FORBID_TAGS[tagName] || !(EXTRA_ELEMENT_HANDLING.tagCheck instanceof Function && EXTRA_ELEMENT_HANDLING.tagCheck(tagName)) && !ALLOWED_TAGS[tagName]) && _sanitizeDisallowedNode(currentNode, tagName, root2)) return true;
      if (nodeType === NODE_TYPE.element && !_checkValidNamespace(currentNode)) {
        _forceRemove(currentNode);
        return true;
      }
      if ((tagName === "noscript" || tagName === "noembed" || tagName === "noframes") && regExpTest(FALLBACK_TAG_CLOSE, currentNode.innerHTML)) {
        _forceRemove(currentNode);
        return true;
      }
      if (SAFE_FOR_TEMPLATES && nodeType === NODE_TYPE.text) {
        const text2 = currentNode.textContent;
        const content = _stripTemplateExpressions(text2);
        if (text2 !== content) {
          arrayPush(DOMPurify.removed, { element: currentNode.cloneNode() });
          currentNode.textContent = content;
        }
      }
      _executeHooks(hooks.afterSanitizeElements, currentNode, null);
      return _handleHookDetachedNode(currentNode, root2);
    };
    const _isValidAttribute = function _isValidAttribute2(lcTag, lcName, value) {
      if (FORBID_ATTR[lcName]) return false;
      if (_isPatchLinkageAttribute(lcName, lcTag)) return false;
      if (SANITIZE_DOM && (lcName === "id" || lcName === "name") && (value in document2 || value in formElement)) return false;
      const nameIsPermitted = ALLOWED_ATTR[lcName] || EXTRA_ELEMENT_HANDLING.attributeCheck instanceof Function && EXTRA_ELEMENT_HANDLING.attributeCheck(lcName, lcTag);
      if (ALLOW_DATA_ATTR && regExpTest(DATA_ATTR$1, lcName)) return true;
      if (ALLOW_ARIA_ATTR && regExpTest(ARIA_ATTR$1, lcName)) return true;
      if (!nameIsPermitted) return _isBasicCustomElement(lcTag) && _matchesNameCheck(CUSTOM_ELEMENT_HANDLING.tagNameCheck, lcTag) && _matchesNameCheck(CUSTOM_ELEMENT_HANDLING.attributeNameCheck, lcName, lcTag) || lcName === "is" && CUSTOM_ELEMENT_HANDLING.allowCustomizedBuiltInElements && _matchesNameCheck(CUSTOM_ELEMENT_HANDLING.tagNameCheck, value);
      if (URI_SAFE_ATTRIBUTES[lcName]) return true;
      const compactValue = stringReplace(value, ATTR_WHITESPACE$1, "");
      if (regExpTest(IS_ALLOWED_URI$1, compactValue)) return true;
      if ((lcName === "src" || lcName === "xlink:href" || lcName === "href") && lcTag !== "script" && stringIndexOf(value, "data:") === 0 && DATA_URI_TAGS[lcTag]) return true;
      if (ALLOW_UNKNOWN_PROTOCOLS && !regExpTest(IS_SCRIPT_OR_DATA$1, compactValue)) return true;
      return !value;
    };
    const RESERVED_CUSTOM_ELEMENT_NAMES = addToSet({}, [
      "annotation-xml",
      "color-profile",
      "font-face",
      "font-face-format",
      "font-face-name",
      "font-face-src",
      "font-face-uri",
      "missing-glyph"
    ]);
    const _isBasicCustomElement = function _isBasicCustomElement2(tagName) {
      return !RESERVED_CUSTOM_ELEMENT_NAMES[stringToLowerCase(tagName)] && regExpTest(CUSTOM_ELEMENT$1, tagName);
    };
    const _applyTrustedTypesToAttribute = function _applyTrustedTypesToAttribute2(lcTag, lcName, namespaceURI, value) {
      if (trustedTypesPolicy && typeof trustedTypes === "object" && typeof trustedTypes.getAttributeType === "function" && !namespaceURI) switch (trustedTypes.getAttributeType(lcTag, lcName)) {
        case "TrustedHTML":
          return _createTrustedHTML(value);
        case "TrustedScriptURL":
          return _createTrustedScriptURL(value);
      }
      return value;
    };
    const _setAttributeValue = function _setAttributeValue2(currentNode, name, namespaceURI, value) {
      try {
        if (namespaceURI) currentNode.setAttributeNS(namespaceURI, name, value);
        else currentNode.setAttribute(name, value);
        if (_isClobbered(currentNode)) {
          _forceRemove(currentNode);
          return false;
        }
        return true;
      } catch (_) {
        _removeAttribute(name, currentNode);
        return false;
      }
    };
    const _isUnsafeAttributeValue = function _isUnsafeAttributeValue2(name, value) {
      if (SAFE_FOR_XML && regExpTest(ATTR_VALUE_BREAKOUT, value)) return true;
      return stringToLowerCase(name) === "attributename" && stringIndexOf(value, "href") !== -1;
    };
    const _sanitizeAttributes = function _sanitizeAttributes2(currentNode, root2) {
      _executeHooks(hooks.beforeSanitizeAttributes, currentNode, null);
      if (_handleHookDetachedNode(currentNode, root2)) return;
      const attributes = _readAttributes(currentNode);
      if (!attributes || _isClobbered(currentNode)) return;
      ALLOWED_ATTR = _forkSharedAllowlist(hooks.uponSanitizeAttribute, ALLOWED_ATTR, DEFAULT_ALLOWED_ATTR, SET_CONFIG_ALLOWED_ATTR);
      const hookEvent = {
        attrName: "",
        attrValue: "",
        keepAttr: true,
        allowedAttributes: ALLOWED_ATTR,
        forceKeepAttr: void 0
      };
      let l3 = attributes.length;
      const lcTag = transformCaseFunc(_readNodeName(currentNode));
      while (l3--) {
        const attr = attributes[l3];
        if (!attr) continue;
        const name = attr.name, namespaceURI = attr.namespaceURI, attrValue = attr.value;
        const lcName = transformCaseFunc(name);
        const initValue = attrValue;
        let value = name === "value" ? initValue : stringTrim(initValue);
        let recreatedNamedProp = false;
        hookEvent.attrName = lcName;
        hookEvent.attrValue = value;
        hookEvent.keepAttr = true;
        hookEvent.forceKeepAttr = void 0;
        _executeHooks(hooks.uponSanitizeAttribute, currentNode, hookEvent);
        value = hookEvent.attrValue;
        if (SANITIZE_NAMED_PROPS && (lcName === "id" || lcName === "name") && stringIndexOf(value, SANITIZE_NAMED_PROPS_PREFIX) !== 0) {
          _removeAttribute(name, currentNode, attr);
          value = SANITIZE_NAMED_PROPS_PREFIX + value;
          recreatedNamedProp = true;
        }
        if (_isUnsafeAttributeValue(name, value)) {
          _removeAttribute(name, currentNode, attr);
          continue;
        }
        if (hookEvent.forceKeepAttr) continue;
        if (!hookEvent.keepAttr) {
          _removeAttribute(name, currentNode, attr);
          continue;
        }
        if (!ALLOW_SELF_CLOSE_IN_ATTR && regExpTest(SELF_CLOSING_TAG, value)) {
          _removeAttribute(name, currentNode, attr);
          continue;
        }
        if (SAFE_FOR_TEMPLATES) value = _stripTemplateExpressions(value);
        if (!_isValidAttribute(lcTag, lcName, value)) {
          _removeAttribute(name, currentNode, attr);
          continue;
        }
        value = _applyTrustedTypesToAttribute(lcTag, lcName, namespaceURI, value);
        if (value !== initValue) {
          if (_setAttributeValue(currentNode, name, namespaceURI, value) && recreatedNamedProp) arrayPop(DOMPurify.removed);
        }
      }
      _executeHooks(hooks.afterSanitizeAttributes, currentNode, null);
      _handleHookDetachedNode(currentNode, root2);
    };
    const _sanitizeNode = function _sanitizeNode2(node, root2) {
      _sanitizeElements(node, root2);
      _sanitizeAttributes(node, root2);
      if (_isDocumentFragment(node.content)) _sanitizeShadowDOM2(node.content);
    };
    const _sanitizeShadowDOM2 = function _sanitizeShadowDOM(fragment) {
      let shadowNode = null;
      const shadowIterator = _createNodeIterator(fragment);
      _executeHooks(hooks.beforeSanitizeShadowDOM, fragment, null);
      while (shadowNode = shadowIterator.nextNode()) {
        _executeHooks(hooks.uponSanitizeShadowNode, shadowNode, null);
        _sanitizeNode(shadowNode, fragment);
        if (_readNodeType(shadowNode) === NODE_TYPE.element) {
          const innerSr = getShadowRoot(shadowNode);
          if (_isDocumentFragment(innerSr)) {
            _sanitizeAttachedShadowRoots(innerSr);
            _sanitizeShadowDOM2(innerSr);
          }
        }
      }
      if (SAFE_FOR_TEMPLATES) _scrubOwnCharacterData(fragment);
      _executeHooks(hooks.afterSanitizeShadowDOM, fragment, null);
    };
    const _sanitizeAttachedShadowRoots = function _sanitizeAttachedShadowRoots2(root2) {
      const stack = [{
        node: root2,
        shadow: null
      }];
      while (stack.length > 0) {
        const item = stack.pop();
        if (item.shadow) {
          _sanitizeShadowDOM2(item.shadow);
          continue;
        }
        const node = item.node;
        const isElement = _readNodeType(node) === NODE_TYPE.element;
        const childNodes = getChildNodes(node);
        if (childNodes) for (let i = childNodes.length - 1; i >= 0; --i) stack.push({
          node: childNodes[i],
          shadow: null
        });
        if (isElement) {
          const rootName = getNodeName ? getNodeName(node) : null;
          if (typeof rootName === "string" && transformCaseFunc(rootName) === "template") {
            const content = node.content;
            if (_isDocumentFragment(content)) stack.push({
              node: content,
              shadow: null
            });
          }
        }
        if (isElement) {
          const sr = getShadowRoot(node);
          if (_isDocumentFragment(sr)) stack.push({
            node: null,
            shadow: sr
          }, {
            node: sr,
            shadow: null
          });
        }
      }
    };
    const _sanitize = function _sanitize2(dirty) {
      let cfg = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {};
      let body = null;
      let importedNode = null;
      let currentNode = null;
      let returnNode = null;
      IS_EMPTY_INPUT = !dirty;
      if (IS_EMPTY_INPUT) dirty = "<!-->";
      if (typeof dirty !== "string" && !_isNode(dirty)) {
        dirty = stringifyValue(dirty);
        if (typeof dirty !== "string") throw typeErrorCreate("dirty is not a string, aborting");
      }
      if (!DOMPurify.isSupported) return dirty;
      if (SET_CONFIG) {
        ALLOWED_TAGS = SET_CONFIG_ALLOWED_TAGS;
        ALLOWED_ATTR = SET_CONFIG_ALLOWED_ATTR;
      } else _parseConfig(cfg);
      ACTIVE_CONFIG = CONFIG;
      DOMPurify.removed = [];
      const inPlace = IN_PLACE && typeof dirty !== "string" && _isNode(dirty);
      let inPlaceNodes = [];
      const outerVisited = IN_PLACE_VISITED;
      const outerReturns = IN_PLACE_RETURNS;
      if (inPlace) {
        _neutralizePatchLinkage(dirty);
        inPlaceNodes = _collectLiveNodes(dirty);
        const nn2 = _readNodeName(dirty);
        if (typeof nn2 === "string") {
          const tagName = transformCaseFunc(nn2);
          if (!ALLOWED_TAGS[tagName] || FORBID_TAGS[tagName]) {
            _failClosed(dirty, inPlaceNodes);
            throw typeErrorCreate("root node is forbidden and cannot be sanitized in-place");
          }
        }
        if (_isClobbered(dirty)) {
          _failClosed(dirty, inPlaceNodes);
          throw typeErrorCreate("root node is clobbered and cannot be sanitized in-place");
        }
        IN_PLACE_VISITED = setCreate();
        IN_PLACE_RETURNS = mapCreate();
      } else if (_isNode(dirty)) {
        body = _initDocument("<!---->");
        const scratchDocument = body.ownerDocument;
        importedNode = scratchDocument.importNode(dirty, true);
        const isHtmlElement = importedNode.nodeType === NODE_TYPE.element && _readNamespaceURI(importedNode) === HTML_NAMESPACE;
        if (isHtmlElement && scratchDocument.body && importedNode.nodeName === "BODY") {
          scratchDocument.documentElement.replaceChild(importedNode, scratchDocument.body);
          body = importedNode;
        } else if (isHtmlElement && importedNode.nodeName === "HTML") {
          scratchDocument.replaceChild(importedNode, scratchDocument.documentElement);
          body = importedNode;
        } else body.appendChild(importedNode);
        _sanitizeAttachedShadowRoots(body);
      } else {
        if (!RETURN_DOM && !SAFE_FOR_TEMPLATES && !WHOLE_DOCUMENT && dirty.indexOf("<") === -1) return _signOutput(dirty);
        body = _initDocument(dirty);
        if (!body) return RETURN_DOM ? null : RETURN_TRUSTED_TYPE ? emptyHTML : "";
      }
      if (body && FORCE_BODY) _forceRemove(body.firstChild);
      const walkRoot = inPlace ? dirty : body;
      let mirrorObserver = null;
      try {
        if (inPlace) {
          mirrorObserver = _observeMirrorTargets(inPlaceNodes);
          _sanitizeAttachedShadowRoots(dirty);
        }
        const nodeIterator = _createNodeIterator(walkRoot);
        while (currentNode = nodeIterator.nextNode()) _sanitizeNode(currentNode, walkRoot);
        if (inPlace) _sanitizeUnvisitedNodes(dirty, inPlaceNodes);
      } catch (error) {
        if (inPlace) _failClosed(dirty, inPlaceNodes);
        throw error;
      } finally {
        if (mirrorObserver) _neutralizeMirrorCopies(mirrorObserver);
        IN_PLACE_VISITED = outerVisited;
        IN_PLACE_RETURNS = outerReturns;
      }
      if (inPlace) {
        if (_neutralizeDiscarded(dirty, inPlaceNodes)) throw typeErrorCreate("a node selected for removal could not be safely returned; refusing to sanitize in place");
        if (SAFE_FOR_TEMPLATES) _scrubTemplateExpressions2(dirty);
        return dirty;
      }
      if (RETURN_DOM) {
        if (SAFE_FOR_TEMPLATES) _scrubTemplateExpressions2(body);
        if (RETURN_DOM_FRAGMENT) {
          returnNode = createDocumentFragment.call(body.ownerDocument);
          while (body.firstChild) returnNode.appendChild(body.firstChild);
        } else returnNode = body;
        if (ALLOWED_ATTR.shadowroot || ALLOWED_ATTR.shadowrootmode) returnNode = importNode.call(originalDocument, returnNode, true);
        return returnNode;
      }
      if (SAFE_FOR_TEMPLATES) _scrubOwnCharacterData(body);
      let serializedHTML = WHOLE_DOCUMENT ? body.outerHTML : body.innerHTML;
      if (WHOLE_DOCUMENT && ALLOWED_TAGS["!doctype"] && body.ownerDocument && body.ownerDocument.doctype && body.ownerDocument.doctype.name && regExpTest(DOCTYPE_NAME, body.ownerDocument.doctype.name)) serializedHTML = "<!DOCTYPE " + body.ownerDocument.doctype.name + ">\n" + serializedHTML;
      return _signOutput(serializedHTML);
    };
    DOMPurify.sanitize = function(dirty) {
      let cfg = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {};
      const outerConfig = ACTIVE_CONFIG;
      const outerTags = ALLOWED_TAGS;
      const outerAttr = ALLOWED_ATTR;
      const outerRemoved = DOMPurify.removed;
      ACTIVE_CONFIG = null;
      try {
        return _sanitize(dirty, cfg);
      } finally {
        ACTIVE_CONFIG = outerConfig;
        if (outerConfig) {
          if (!SET_CONFIG) _parseConfig(outerConfig);
          ALLOWED_TAGS = outerTags;
          ALLOWED_ATTR = outerAttr;
          DOMPurify.removed = outerRemoved;
        }
      }
    };
    DOMPurify.setConfig = function() {
      let cfg = arguments.length > 0 && arguments[0] !== void 0 ? arguments[0] : {};
      _parseConfig(cfg);
      SET_CONFIG = true;
      SET_CONFIG_ALLOWED_TAGS = ALLOWED_TAGS;
      SET_CONFIG_ALLOWED_ATTR = ALLOWED_ATTR;
    };
    DOMPurify.clearConfig = function() {
      CONFIG = null;
      SET_CONFIG = false;
      SET_CONFIG_ALLOWED_TAGS = null;
      SET_CONFIG_ALLOWED_ATTR = null;
      trustedTypesPolicy = defaultTrustedTypesPolicy;
      emptyHTML = "";
    };
    DOMPurify.isValidAttribute = function(tag, attr, value) {
      if (!CONFIG) _parseConfig({});
      const lcTag = transformCaseFunc(tag);
      const lcName = transformCaseFunc(attr);
      if (typeof value === "string" && (_isUnsafeAttributeValue(attr, value) || !ALLOW_SELF_CLOSE_IN_ATTR && regExpTest(SELF_CLOSING_TAG, value))) return false;
      return _isValidAttribute(lcTag, lcName, value);
    };
    DOMPurify.addHook = function(entryPoint, hookFunction) {
      if (typeof hookFunction !== "function") return;
      if (!objectHasOwnProperty(hooks, entryPoint)) return;
      arrayPush(hooks[entryPoint], hookFunction);
    };
    DOMPurify.removeHook = function(entryPoint, hookFunction) {
      if (!objectHasOwnProperty(hooks, entryPoint)) return;
      if (hookFunction !== void 0) {
        const index = arrayLastIndexOf(hooks[entryPoint], hookFunction);
        return index === -1 ? void 0 : arraySplice(hooks[entryPoint], index, 1)[0];
      }
      return arrayPop(hooks[entryPoint]);
    };
    DOMPurify.removeHooks = function(entryPoint) {
      if (!objectHasOwnProperty(hooks, entryPoint)) return;
      hooks[entryPoint] = [];
    };
    DOMPurify.removeAllHooks = function() {
      hooks = _createHooksMap();
    };
    return DOMPurify;
  }
  var purify_default = createDOMPurify();

  // src/avatars.ts
  var AVATARS = {
    "bmad": `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 762 762" fill="none" shape-rendering="auto"><g><path d="M396 164.8a224.8 224.8 0 0 1 104.8 42.4c6.2 4.9 12.5 9.4 18 15a225.4 225.4 0 0 1 71.8 149 58.5 58.5 0 0 1 50.9 42.2 71 71 0 0 1-27.6 76.5c-11 7.7-24.5 12-38 11.7-5 0-10-1.6-15-1.8-1.9 2.2-3.3 4.9-4.8 7.3A223.3 223.3 0 0 1 389 609.8c-11 .7-21.9 2-33 .7a223.7 223.7 0 0 1-178.8-342.3A223.4 223.4 0 0 1 352 163.5c14.6-1.4 29.4-.3 44 1.3Z" fill="#000"/><path fill-rule="evenodd" clip-rule="evenodd" d="M498.8 213.2A216 216 0 0 0 363 169c-13-.2-26.2 1.6-39 4a218 218 0 0 0-113.6 365.5 218.5 218.5 0 0 0 260.4 40.2c35-18.8 64.2-47.3 84.4-81.5l-3-1.6c-2.8-1.4-5.7-3-8-5-2.2-2-.3-5.8 2.7-4.7 1.5.7 3 1.6 4.4 2.4a55 55 0 0 0 59.6-3.6 64.5 64.5 0 0 0 25-69.8 53.1 53.1 0 0 0-24-31 52.6 52.6 0 0 0-47-2.8c-1.6.8-3.4 1.5-5 1.3-2.5-.2-2.8-4.2-.6-5.2 8-4 16.5-5.6 25.4-6.4a217 217 0 0 0-72-146.4c-4.4-4-8.7-8.1-13.9-11.3Zm107.6 196.2c2-1.2 1.3-5.1-1.4-5-2 0-4.2.8-6.2 1.6l-1.4.4a95.1 95.1 0 0 0-25.5 12.4c-2.2 2-2.2 4.4.1 6.2a92 92 0 0 0 5.2 2.8 36 36 0 0 1 13 9.2c-.2 1.9-2 3.4-3.4 4.5l-.2.2c-3.9 3-8.8 5-13.6 7-2.5 1-4.9 2-7.1 3.1-1.7.8-2.6 2.2-1.6 3.9 1 2 3.2 1.1 5 .5l.6-.2 5.4-2.3c5.4-2.3 11-4.5 15.4-8 2.7-2.1 5.1-5.1 5.4-8.7-.5-3.4-2.7-5.7-5.3-7.8a83 83 0 0 0-11.6-7.2l-1.1-.6c5.4-3 10.8-5.6 16.6-7.7l5-1.7a52 52 0 0 0 6.7-2.6Z" fill="#ffdfc4"/><g transform="translate(-161 -83)"><path d="M561.9 423.3c1.8.4 1.9 1.9 2 3.5 0 6.7-1 13.4-.8 20.1 8.3.6 16 2 24 4.5 3.2-7.1 6-14.4 8.8-21.6 1-1.8 1.5-4.1 4-3.8 2.4.3 2.6 3 1.8 4.8l-9 22.6a69.9 69.9 0 0 1 18.1 10.8c5-4.6 9.7-9.4 14.7-13.8 1.6-1.6 3.3-1 5.3-1.1-.2 2 .3 3.6-1.4 5.1-4.7 4.8-9.7 9.3-14.6 13.9a30 30 0 0 1 6.7 16.7c.7 9.9-4.8 18.2-12 24.4a78.6 78.6 0 0 1-40.5 16.1c-16.6 1.9-33.8.9-49.5-5A56.4 56.4 0 0 1 495 504c-5-6.4-7.8-14.7-5.7-22.8 2.4-9.9 9.9-17.3 18.3-22.4 14.8-9 32.4-12.1 49.5-12.1.2-6.6.5-13.2 1.1-19.7 0-2 1.2-4.3 3.6-3.7ZM372 441.4c2-.2 2.6 2.2 3.1 3.6 1.2 5 1.3 10.2 2.2 15.3a99 99 0 0 1 25.7.7c10.9 2 22 6 30.1 13.9 5 4.6 8.5 11.2 8.3 18.1a27 27 0 0 1-10 18.5 65 65 0 0 1-33 13.7 84 84 0 0 1-47.3-6.3c-8.5-4.1-17-11.2-19.2-20.8-1.3-5.2 0-10 2-14.8-3.9-3.5-7.7-7-11.5-10.7-.8-1-2.4-2.2-2-3.6 0-2.6 3.5-3 5-1.4 4 3.5 7.7 7.4 11.7 10.9 3.4-3.6 7-6.6 11.1-9.2l-8.2-18.4c-1.1-2.2-.9-4.4-.7-6.8 1.2.2 2.6.3 3.8.8 1.2 1.2 1.8 3 2.6 4.5 2.5 5.7 5.1 11.4 7.5 17.2 6-2.6 12-4.3 18.3-5.6-.4-5.4-1.7-10.6-2-16 0-1.6.4-4.1 2.5-3.6Z" fill="#000"/><path d="M539.5 453.7a103 103 0 0 1 44.2 2.6c9.5 3 19.2 7.5 26 15 4.3 5 7 11.1 6 17.7-1.1 7.2-5.8 13-11.4 17.3a73.5 73.5 0 0 1-31.1 12.8 101.6 101.6 0 0 1-47.7-2.6c-9.4-3-19-7.8-25.5-15.5-4.3-5-6.9-12.4-4.9-19 1.6-6.6 6.7-12 12-16a76 76 0 0 1 32.4-12.3ZM371.5 467c15.6-3 33-1.8 47.4 5 6.4 3 13.4 8.2 15.8 15.1 2 5.7.3 11.8-3.3 16.3a43.5 43.5 0 0 1-18.6 12.3 80.5 80.5 0 0 1-39.8 3.8c-9-1.3-18.4-4.3-26-9.6-5.1-4-9.5-9-9.8-15.9-.2-6.6 3.9-12 8.7-16.1a59.4 59.4 0 0 1 25.6-11Z" fill="#fff"/><path d="M592.2 469.2c2.2-1.6 4.7-.3 6 1.7 1.8 3 2.1 6.6 2.5 10.1.4 5.2.8 10.7-.3 15.9-.3 1.3-1 2.6-2 3.5-3 1.4-6.9-1.3-7.6-4.2-2-6.2-2-13.2-1.4-19.7.4-2.3.6-5.9 2.8-7.3ZM413.3 476.3a4 4 0 0 1 6 2.4c1.8 5.1 1.9 11 2 16.3-.1 3.1-.4 8-3.8 9.5-2.6 1-4.6-1.4-5.4-3.6a45.1 45.1 0 0 1-1.5-17c.2-2.3.4-6.2 2.7-7.6Z" fill="#000"/></g><g transform="translate(-161 -83)"><path d="M614 407a133.9 133.9 0 0 0-92-35 175 175 0 0 0-26.4 3c-1.5 3.3-2.5 6.6-3.5 10l-1.2 3.7v-1.4a170 170 0 0 0-1.4-11.4l-3.2-1.5-.8 1.1c-.6.8-1.3 1.6-1.3 2.4 0 3.8.3 7.5.7 11.3.3 2.8.6 5.5.7 8.3l.2 2.2c.1 2.4.3 5 1.6 6.9 2.9.7 6-.4 9-1.4l3.1-1c19-5.5 39.2-6.8 58.7-4.4 20 2.3 40 8.3 57.4 18.6 2 1 4 1.8 6.2 2.5l1.7-3.4c-2.7-4-6-7.3-9.5-10.5ZM422.3 399.6c0-4.2.2-8.5 0-12.7-.3-2.5-1.9-2.5-3.7-2.6h-1c-1 3.6-1 7.5-1.2 11.3l-.3 5-4.5-11.4-.4-.8c-.4-1.1-.9-2.3-2.2-2.3-2.5 0-5 .4-7.5.9l-3.5.6a128 128 0 0 0-52 20.3 53 53 0 0 0-16.7 18.5c-1.5 3.2-2.9 6.5-1.6 10h.4c1 .4 2.6.9 3.4.1a92 92 0 0 0 2.7-2.1c2-1.7 4.1-3.4 6.5-4.6a152.8 152.8 0 0 1 68.3-15.3c1.9 0 3.7.2 5.5.5 1.9.3 3.7.5 5.6.5 1.8-1.2 1.9-3.6 2-5.7V408c0-2.8 0-5.6.2-8.4Z" fill="#000"/></g><g transform="translate(-161 -83)"><path d="M473 557.8a84.3 84.3 0 0 1 43.7 8.6 188.2 188.2 0 0 1-65.7 15.5c-7.2 0-14.3.2-21.5-.6.7-5.9 3-9.6 7.7-13a68 68 0 0 1 35.8-10.5Z" fill="#D31E1E"/><path d="m525 563.7 1.2 2.3c.4 2.7-2 3.4-3.8 4.4a184 184 0 0 1-85.8 17c-5-.6-10.2-.7-15-2-2.3-1-2.6-4-.3-5.2 2.7 0 5.5.9 8.2 1 7.2 1 14.3.7 21.5.7 22.5-.8 45-6.8 65.7-15.5 2.8-1.2 5.2-2.6 8.3-2.7Z" fill="#000"/><path d="M510.2 575.4c-2 10.1-10.3 17.2-19.2 21.6a56.4 56.4 0 0 1-34 4.8c-8.7-1.8-16.5-6.2-20.4-14.5a184 184 0 0 0 73.7-12Z" fill="#D31E1E"/></g><g transform="translate(-161 -83)"></g><g transform="translate(-161 -83)"></g><g transform="translate(-161 -83)"><g fill-rule="evenodd" clip-rule="evenodd"><path d="M565 187.8c14.4 3.8 29.8 8.3 42.4 16.1 11-5.8 23.2-8.4 35.6-8.8a98.4 98.4 0 0 1 78.4 40.5 84 84 0 0 1 16.8 50.3c23.3-1.6 44.4 7.4 62.8 21a171.7 171.7 0 0 1 59.1 86c4.5 14.3 6.4 29.2 7 44.1l-.6 7.5-.3 4.3a88 88 0 0 1-13.6 40.2 170.2 170.2 0 0 1 26 52.5c7 23.2 9.8 49.3 4 73 8 .4 15.8.9 23.6 2.2 11.8 2.3 23.1 8.3 32.9 15.2a68.2 68.2 0 0 1 26.4 33.6c4.1 12 4 23.8 3.6 36.3v5.8c-.1 6.6-.2 13.3 1.5 19.4 2 8 6.8 15.3 13.3 20.1 5.7 3.9 12 6.7 19 5.8h1.8c2.4-.2 5-.4 5.1 3a40 40 0 0 1-14 14.9c-8.4 5.5-18 9.8-28.1 10.1v.5c.1 5.8.3 11.3-.5 17.1-1.6 10.7-5.1 21-10.2 30.5a130.1 130.1 0 0 1-43 46.5l-1.1-.6c-1.3-.7-2.8-1.6-2.8-3 0-1.5.2-3 .4-4.6.2-1.8.4-3.5.4-5.3a37 37 0 0 0-12.5-26.4c-9.8-9-23-13.9-36.3-14.6a70.6 70.6 0 0 1 9 56c-4.2 18.1-14 34.9-27.6 47.5a79.7 79.7 0 0 1-44.1 21.7c-.5 3.5-1.2 7-3 10.1a46.2 46.2 0 0 1-20.8 18.3A57.1 57.1 0 0 1 743 980c-2.4-.3-4.3-2.6-3.3-5l2.4-2.3c1.7-1.5 3.3-3 4.4-5.2 4.8-8.6 6-19.3 2.7-28.7a28 28 0 0 0-18.7-18.3A42.7 42.7 0 0 0 713 919c-11.5 1.4-22.5 5.4-33.3 9.4l-9.1 3.2c-15.7 5.2-31 9.8-47.6 10.5-14-.1-27.7-3.6-38.9-12.3a56 56 0 0 1-20.7-34.8c-2.6-12.8-2-25.7.4-38.4a79.4 79.4 0 0 0-26.6 46.4c-.9 5.5-.5 10.8.6 16.2.6 2-.4 2.7-1.7 3.6l-1 .8c-5.4-3.4-7.8-8.5-10.5-14l-.4-.8c-4-8.9-7-18-8.4-27.8-.8-9.1-.3-18.3 2-27.2 2.5-9.6 7-19.8 14.3-26.7 6.4-5.7 14.9-9.4 23.1-13a211.2 211.2 0 0 0 10.7-4.9c6.4-3 12.6-6 15.6-12.7 4.6-10.8 2.6-23.8-.2-34.8A60.2 60.2 0 0 1 546 786a78.9 78.9 0 0 1-51-3.2 65 65 0 0 1-1 24 65.9 65.9 0 0 1-29 38.2 111 111 0 0 1-56.7 16.5c-.9 13.4-8 24.3-17.3 33.5a117.6 117.6 0 0 1-53.5 28.7 104.1 104.1 0 0 1-43.7 2l-1-.3c-1.6-.4-3.1-.7-4-2.3-.2-2 0-4.3 2.4-4.8l3-.6c4.8-1 9.3-1.8 13.4-5 4.8-3.8 6.7-9.8 7.2-15.7.1-8-4-14.9-9.7-20a68.8 68.8 0 0 0-27.3-13.6c-7.8-2-15.8-3.9-23.8-4.4-5.2-.6-10.7-.2-16.1.2-6 .4-11.8.9-17.4 0a39.4 39.4 0 0 1-23.2-12.6c-4.6-5-7.2-11.2-8.8-17.8-5 7.4-7.8 16.4-5.6 25.2a14 14 0 0 0 3.1 5.6c.7.8 1.3 1.6 1.8 2.5.3 2.7-3.5 4.7-5.8 3.7-10.3-2.6-20-6-26.8-14.6a38.8 38.8 0 0 1-37.8-10.6A74.8 74.8 0 0 1 98 803c-3.7-17.5-3.4-36 .5-53.5 3.9-17.4 11.8-35.3 24.5-48.2a31.3 31.3 0 0 1-14.2-18.3 66.7 66.7 0 0 1-1.6-34 53 53 0 0 1 16-30.4 28.6 28.6 0 0 1-13-15 48.4 48.4 0 0 1 5.6-43.8c3-4.4 7.1-8.6 12-11 2-1.3 5.1-.3 5.4 2.2-.1 1.6-.5 3.3-.9 4.9-.4 1.7-.8 3.3-1 5-1 8.9 2.2 18 8.5 24.2a38 38 0 0 0 25.2 10.4c13 .4 26-4.3 36-12.6a47 47 0 0 0 16.3-26.8c-8.8-17.9-9.6-37.6-8-57.1a119.5 119.5 0 0 1 19.3-52.7c1-1.5 2-3 .8-4.7a93.3 93.3 0 0 1-10.2-51.8 141.5 141.5 0 0 1 85.5-115c15.9-6.5 33-9.3 50-7.4 2-8.3 5-16.3 8.9-23.8a93.5 93.5 0 0 1 25-29c21.2-17 48-25.8 74.4-30.4 34-5.7 68.7-5 102 3.7Zm-147.4 115a48 48 0 0 0-7 15.1c-.9 4.7-1.8 9.4-1.7 14.1 0 2.4 2.4 5.6 5 4a157.6 157.6 0 0 1 33-15.2c19.9-6.3 40.3-8.5 61-9.3 17.6 0 35 2 52 6.8 1.2.3 1.6 1.2 2.1 2.2l.5 1c3.4 7 6.5 14.3 9.6 21.5 3 7 6 13.9 9.2 20.7a220.8 220.8 0 0 0 30.5 48.4c8.4 10 18 18.9 28.8 26.3a73 73 0 0 0 35.3 13.6c2.8.2 5.6.2 8.4.2h5c1.6 9.9.5 19.7-1 29.6-2.4 16.5-7 32.7-13.3 48.2a129.2 129.2 0 0 1-19.6 32.5 153.4 153.4 0 0 1-34.9 30c-8 5.3-15.6 11-22.6 17.4A110.3 110.3 0 0 0 574 641a105.8 105.8 0 0 0-12.2 44.5l-2 .2c-9.6 1.1-19.2 2.3-29 2.1a216 216 0 0 1-85.6-16.2c-27-11-51.5-27.7-72.2-48.2V621.4c0-5.3 0-10.4-1-15.6-3.3-20-12.7-37.8-25.4-53.5a202.2 202.2 0 0 0-22.6-22.8l-5-4.6-.6-.5c-1-1-2-2-2.4-3.4a216.6 216.6 0 0 1 49.5-196.2 47 47 0 0 0 9 9.6c1 .9 2.2 1 3.5 1l1 .2c7.9-16 22.6-25.9 38.5-32.8Zm370.7 178a51.4 51.4 0 0 0-46.7-20.6c7 18.2 12.8 36.1 13.4 55.8.8 21.4-4 43-12.3 62.6a60.5 60.5 0 0 0 41.6-22.3 64.3 64.3 0 0 0 14.9-41.3 56 56 0 0 0-11-34.3Z" fill="#000"/><path d="M519 186.7c21.5.9 42.9 5.5 63.2 12.2 7.4 2.5 14.7 5.5 21.4 9.5 1.6 1 3.5 1.8 5.4 1.2l3.9-1.8 3.3-1.5c8.1-3.3 17-5.2 25.8-5.2a92 92 0 0 1 80.3 46.5 74.4 74.4 0 0 1 9.7 39.6c-.3 2.1-.6 4.4 2 4.9l5-.3c2.4-.2 4.7-.4 7-.3 16.6.5 33.2 7.5 46.9 16.7a159.2 159.2 0 0 1 52 62A156.6 156.6 0 0 1 861 434c.3 17.6-3 35.5-12.6 50.5l-.8 1.5c-1.1 1.8-2.2 3.5-.4 5.7 13 17.2 22.3 37.5 27.7 58.3 5.1 20.3 7.4 43.4 1.7 63.8-6-1.1-11.7-2.3-16.9-5.6a66.7 66.7 0 0 1-19-17 28 28 0 0 1-3.7-8.6h-1.4c-1.2 0-2.1-.2-2.9 1.3-.5 2.7 1 5.7 2.2 8a58.6 58.6 0 0 0 15 16.2 51 51 0 0 0 14.5 8.7 97.9 97.9 0 0 0 27.8 4.2c4 .2 7.8.4 11.7 1.2a76.4 76.4 0 0 1 28 11.9 66 66 0 0 1 27 30.8 78.3 78.3 0 0 1 4.3 34.6c-.4 7.5-.8 14.9.5 22.5a43 43 0 0 0 14.3 27.9c6.4 5.4 14 8.6 22.5 9.2a52.7 52.7 0 0 1-35.4 16.2c-2.8 1.2-3.6 6.2-3.3 9 .6 12.6-2.2 25-7.3 36.5-8.2 18.3-22 33.7-38 45.8.7-8.1-1-16-4.9-23.2a54.1 54.1 0 0 0-29.2-24A69.4 69.4 0 0 0 858 815c-3-.2-4.7 3-3.5 5.4.7 1.2 1.6 2.3 2.4 3.4 1.1 1.6 2.3 3.2 3.2 5 7.3 13 8.8 28.1 6.2 42.6a88.6 88.6 0 0 1-25.8 48 75 75 0 0 1-40.8 20.7l-4.6.9c-1.3.8-1.4 2.2-1.6 3.6l-.1 1.3c-.5 7-4.7 12.3-9.8 16.6A55.7 55.7 0 0 1 748 975c3.5-4.5 6.1-9.2 7.4-14.9 3-12.7.6-27.7-9.3-37a39.4 39.4 0 0 0-29.5-10c-13.3.7-26 5.3-38.6 9.8-5 1.8-9.9 3.6-14.9 5.2-14.1 4.4-28 8.6-43 8a52.6 52.6 0 0 1-40.4-18.6 57.7 57.7 0 0 1-11.6-31.2 90.9 90.9 0 0 1 3-35c.5-1.8 1-3.5-.9-4.5-2.1-1-4 .6-5.6 1.9l-1 .8c-18.4 14.6-32.3 37-32.7 60.9-6.6-14.5-11.3-29-9.2-45a60 60 0 0 1 13.1-32.6c5.6-5.8 14-9.4 21.7-12.7l6-2.7 4.1-2c4.5-2 9-4 12.7-7 4-3 6.8-7 8.5-11.8 3.3-9.8 2.5-19.3.8-29.3a219.5 219.5 0 0 0-9.5-31.5c-4.3-12.1-8.6-24.2-10.5-37.7-.6-5.5-.5-11.2-.3-16.8v-.2c1-17.3 8.4-34.5 18-48.8A115 115 0 0 1 617 602l1-.6.8-.6c10.3-7 21-14.4 30.2-22.8a133 133 0 0 0 18.3-21.6 153.2 153.2 0 0 0 20.3-44.6c4-13 6.5-26.3 7.9-39.8.7-8.4.8-16.8-1.4-25.1-3.3-.8-6.9-.7-10.5-.6-2.5 0-5 .1-7.6-.1a66.6 66.6 0 0 1-30-11.2c-9-6-17.6-13-24.9-21.1a206 206 0 0 1-30.2-43.8 570 570 0 0 1-16.4-36.2l-.4-1a211 211 0 0 0-28.8-50.2c-8-10-17.7-18.6-28.3-25.6-14.9-9.6-31.1-16.1-49-16-11.8-.3-23.4 1.3-35 3.3a38.3 38.3 0 0 0-16.2 6.4c-1.1.8-1.1 2-1.1 3.2v1.4h.7c1.6.2 2.8.2 4.2-.8a40 40 0 0 1 17.8-5.6c7.2-1 14.3-2 21.6-2 9.3-.2 18.5-.1 27.5 2.6a107.2 107.2 0 0 1 42.1 24.8 143.9 143.9 0 0 1 28.2 37.8c-16.3-4.2-33-6.5-49.8-6.4a244 244 0 0 0-55.8 7.3 166.8 166.8 0 0 0-38 15.8l.3-2c.7-4.3 1.3-8.6 3-12.4a56.2 56.2 0 0 1 7.3-11.9c1-1.4 2-2.8 1.7-4.7a3.5 3.5 0 0 0-3.5-2.3c-4 .2-8 2-11.8 3.7l-.4.3c-9 4.3-17.5 9.6-24.6 16.6-4 3.8-7 8.1-10.3 12.6a69.7 69.7 0 0 1-9.3-78.3 90.1 90.1 0 0 1 32.4-36.4c23.9-16.1 53.8-23.6 82-26.5 12.7-1 25.2-2 38-.9Zm222.6 273.5c7 18.2 12.8 36.1 13.4 55.8a147.3 147.3 0 0 0 0 0c-.6-19.7-6.4-37.6-13.4-55.8Zm-379.3-141c-7.1-14-11-30.6-8.7-46.2-8.5-.6-17.2-.7-25.6 1a121 121 0 0 0-60.4 31.6 135.2 135.2 0 0 0-41.4 75.4A90.6 90.6 0 0 0 234 438c4.8-6.5 9.5-13 14.8-19.1 1.3-1.6 2.5-3.3 3.6-5l3-4.4c2-1 4.2.1 3.9 2.6-1.6 4.3-4.9 8.3-8 12l-2.3 3a216.5 216.5 0 0 0-16.3 23.6 120 120 0 0 0-16.2 39.2A115 115 0 0 0 215 526c1 9.9 3.3 19.5 7.9 28.2 3.6 7.1 8 13.4 12.5 19.5 5.3 7.3 10.5 14.5 14 23a64.2 64.2 0 0 1 4.4 28.7v.2c-.2 2.2-.4 4.7-2 6.4-1.4 1.4-4.7.4-4.4-1.9 1.1-9.5 1-20-2.4-29-3.3-8.9-9-16.8-14.8-24.8a209 209 0 0 1-8.9-12.9 57.9 57.9 0 0 1-62.3 37.4 39.2 39.2 0 0 1-30.3-21.4 40.5 40.5 0 0 1-2.8-22.5 42.5 42.5 0 0 0-11 42.4c2 6.2 5.9 12.3 12.3 14.6.4.3 1 .5 1.4.6 1.5.6 2.9 1 3.1 2.8.6 2-.8 3-2.2 4l-.2.2a41 41 0 0 0-15 22.8 65.2 65.2 0 0 0-.8 34.3c2.3 7.9 6 15.3 14 18.5 5-3.8 10-7.1 16-9.1 1.5-.5 2.9-.5 4.3-.6h.8l.3 1.2c.3 1.4.6 2.6-.7 3.7l-3.6 1.5c-3 1.2-6 2.4-8.6 4.3a76 76 0 0 0-26.2 34.7 119.3 119.3 0 0 0-6.9 65.5c2.4 12.7 7.4 26 16 35.8a34.5 34.5 0 0 0 26.1 12.7c2 0 4-.3 6-.7 2.2-.4 4.6-.9 7-.6 4.2 8.3 12.8 11.2 21 14-5.4-14-.6-28.7 9.1-39.3 1-1.2 4.4-1 5.2.4.3 1 .3 2.2.3 3.4v2.1a32.7 32.7 0 0 0 27.4 27.5c5.1.7 10 .4 14.9 0l6.1-.4a91 91 0 0 1 23.5 1.5c13.8 2.6 27 6.2 38.7 14.2 6 4.2 11.4 10 14.1 16.7 4.1 9.5 2.4 21.5-4.5 29.4-2.3 2.7-5.3 4.2-8.4 5.9l-.8.4c19.7 1.1 40-4 57.6-12.9a89.3 89.3 0 0 0 32.5-26.6c4.3-6.1 7-12.7 7.9-20.1-10.7 0-21.6-1.5-31.9-4.3-2.9-1-3-3.6-.6-5.4a13 13 0 0 1 5 .6l1.9.4c24.3 5.3 50.7 3.7 73.4-6.6a69.4 69.4 0 0 0 34.2-30.8 49.4 49.4 0 0 0 3-36.8c1.6-2.3 3.6-4.3 6.5-2.8a68.5 68.5 0 0 0 35 7 66.2 66.2 0 0 0 38.5-14.3c5-4.4 8.7-9.2 11.3-15.4l-5-14.8c-5.5-15.3-10.8-30-11.9-47.2-8.4 1.4-16.8 2-25.2 2.4l-4.8.3c-4.8.3-9.4 0-14-.3l-6.8-.5a224.4 224.4 0 0 1-139-62.5c-3 18-13.2 32.2-25.5 45-6.6 7-13.8 13.6-21 20.2a477.5 477.5 0 0 0-16.4 15.5 93.8 93.8 0 0 0-17 21c-2 3.8-3.7 8.4-2.3 12.7 1.6 6.9 7.2 11.5 12.9 15a25.4 25.4 0 0 0 8.7 3.2c1.4.4 3.1 1 3 2.8.3 1.6-1 2.8-2.6 2.8-7.6-.2-14-4.5-19.5-9.3-6-5.4-10-13.4-8.5-21.6 1.3-6.6 5.6-13 9.7-18.2 8-10 17.9-18.9 27.6-27.7 4.7-4.3 9.4-8.6 13.8-12.9a128 128 0 0 0 25-31c5.3-9.8 7.6-21 7.2-32.1-.8-20.8-10-40.5-22.5-56.8-6.8-9-14.8-16.4-22.9-24-4.3-3.9-8.6-8-12.8-12.3-4.3-4.4-7.2-10-9-16-.6-2.1-1-4.8-.2-7 1.8-1.4 3.9-.9 4.5 1.3.6 3.9 1.6 7.4 3.5 10.8a110 110 0 0 0-1-7.6c-.4-2.4-.8-4.8-1-7.2a223.9 223.9 0 0 1 56.4-178Zm369.6 128.3c3-1 4.6 2.3 6 5 .3.8.8 1.6 1.2 2.1a58.5 58.5 0 0 1 41.1 10.2A59.4 59.4 0 0 1 804 503c5.6 28-8.7 58.3-33.3 72.6a69.5 69.5 0 0 1-30.7 9.2c-1.1 1.8-2 3.6-3 5.5l-2.7 4.8c-2.8 5-6 9.9-9.3 14.8-6 9.2-12 18.5-15.6 28.4a36.6 36.6 0 0 0 0 27.4c2.6 6.2 7.1 10.7 12.2 14.8 5.6 4.2 11.6 7 17.7 9.9 4.6 2.1 9.3 4.4 14 7.3a56.8 56.8 0 0 1 25.6 29.5 60.5 60.5 0 0 1 2 27.3l-.1.5c-.7 5.3-1.4 11.2-3.8 16-.5 1.2-2.7 3-4 1.7-1.9-.5-1.2-3.3-.8-4.7 2-6 3-11.6 3.2-18 .7-7.5.4-15-2.4-22a50.5 50.5 0 0 0-20.8-24.2c-5-3.3-10.3-5.8-15.5-8.2-6.2-3-12.4-5.8-18-10.2-5.5-4-10.2-8.8-13.3-14.8a41.3 41.3 0 0 1-2-32.6c3.5-11 10.1-21 16.6-31 3.4-5.1 6.8-10.3 9.7-15.5a145 145 0 0 0 19.3-61.5c1.7-19-2-37.2-7.9-55.1a108.6 108.6 0 0 0-9.5-22.9c-1-1.7-1.7-3.1.4-4.5Z" fill="#8a5a2b"/></g></g><g transform="translate(-161 -83)"></g></g></svg>`,
    "bmad-agent-analyst": `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 980 980" fill="none" shape-rendering="auto"><metadata xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/"><rdf:RDF><rdf:Description><dc:title>Lorelei</dc:title><dc:creator>Lisa Wischofsky</dc:creator><dc:source xsi:type="dcterms:URI">https://www.figma.com/community/file/1198749693280469639</dc:source><dcterms:license xsi:type="dcterms:URI">https://creativecommons.org/publicdomain/zero/1.0/</dcterms:license><dc:rights>Remix of \u201ELorelei\u201D (https://www.figma.com/community/file/1198749693280469639) by \u201ELisa Wischofsky\u201D, licensed under \u201ECC0 1.0\u201D (https://creativecommons.org/publicdomain/zero/1.0/)</dc:rights></rdf:Description></rdf:RDF></metadata><mask id="viewboxMask"><rect width="980" height="980" rx="0" ry="0" x="0" y="0" fill="#fff" /></mask><g mask="url(#viewboxMask)"><g transform="translate(10 -60)"><path d="M663 170c2 0 3 2 4 3 2 6 3 12 2 18 0 17-6 33-14 48l10-3a86 86 0 0 1 68 15c4 3 9 10 8 16l-3-1-12-8c-8-4-16-7-24-8-14-2-28-1-41 2 16 5 29 14 42 24a172 172 0 0 1 53 94c3 14 4 27 5 41 1 20-1 42-2 62 0 16 1 32 4 48 3 11 7 21 12 30 7 11 14 22 23 31 11 13 24 24 32 39 8 16 13 34 13 52 0 12-1 24-5 36-1 3-1 7-4 8-2 2-4 0-4-3 3-13 4-27 4-41-1-18-7-34-17-49s-26-25-39-39l11 24 7 14c12 21 18 43 21 67 1 13 1 26-2 38-2 9-6 18-10 26l-11 13c-2 2-4 2-5 5-2 2-4 3-7 2-2-2-2-4-1-6 3-9 1-19-2-28-2 13-7 25-14 35-9 13-19 25-32 33-7 6-15 11-23 14-7 2-14 4-21 1-2 0-5 1-6-2v-11c-15 8-30 16-46 19-9 3-18 4-27 3-12 0-23-2-34-7-4-2-9-2-13-3-26-5-52-6-78-6-38-1-75 2-113 6l-17 1-17 1c-29 2-57 0-84-9-14-4-26-11-37-20-2 5-1 9-2 14l-1 8c-3 3-7 3-10 2-8-2-13-7-19-12-9-6-16-15-20-25l-7-21c-4-18-2-36 0-54 2-15 4-30 8-44-9 22-15 47-17 71-2 23 2 46 10 68 1 2 3 5 1 7h-4c-3-1-4-5-6-7a176 176 0 0 1-11-78c2-25 9-49 17-73l17-42c10-26 18-51 26-77 2-8 2-16 2-24l3-47c2-16 4-33 9-49l5-20c5-23 15-45 29-64 20-28 47-49 76-66 47-25 100-38 152-41 44-1 90 4 131 19a105 105 0 0 0 55-66l2-4Z" fill="#000000"/><path d="M495 231a231 231 0 0 1 219 204c1 10 2 21 0 30-1 4-1 7-4 8-3-10-3-19-4-29a220 220 0 0 0-239-205c-42 4-83 19-117 44l-17 13a221 221 0 0 0-78 164c0 23 7 43 15 64h17c3 1 4 4 2 6l-6 2c-15 1-31 7-42 17-8 9-14 19-16 31-3 15 0 32 8 45 9 15 24 27 40 33 14 5 29 7 43 5 4-1 8-2 11 0v3c-5 5-11 6-18 7-16 3-33-1-47-8a86 86 0 0 1-47-58c-4-18-1-37 9-53 8-12 20-21 34-26-7-14-10-28-12-43-2-18-2-35 0-53 1-13 4-25 8-38a227 227 0 0 1 99-122c41-28 92-43 142-41Z" fill="#000"/><path d="M535 244a220 220 0 0 1 171 200c1 10 1 19 4 29l-2 18v22c-3 4-4 9-4 14-2 8-2 15-2 23v65c0 21-3 42-11 61-4 13-10 24-18 35-10 12-21 22-34 31-11 9-24 17-37 24l-22 14-12 8 9-2c-3 11-3 24-4 36 0 8 1 16 7 22a235 235 0 0 0 81 45c6 7 11 16 13 25 1 9 0 18-4 27-6 10-14 18-23 24-13 10-28 17-43 22a417 417 0 0 1-217 11c-16-3-33-9-48-17-10-5-21-12-28-21-6-6-10-14-11-22-2-10 0-21 5-30 21-13 39-32 49-54 5-11 7-22 8-34 1-16 0-32-1-47-2-20-3-41-8-61 11 12 23 24 37 32 17 11 36 20 55 26 20 7 41 13 63 18l25 3c3 0 6 0 8-2 2-1 1-2 2-3l-17-2c-29-7-58-16-87-27-18-7-36-15-53-27-18-13-33-30-47-47l-11-16-1-1v-3c-3-2-7-1-11 0-14 2-29 0-43-5-16-6-31-18-40-33-8-13-11-30-8-45 2-12 8-22 16-31 11-10 27-16 42-17l6-2c2-2 1-5-2-6h-17c-8-21-15-41-15-64-1-14 2-27 5-41a221 221 0 0 1 73-123l17-13a230 230 0 0 1 185-39Z" fill="#ffffff"/><path d="M708 513c3 3 2 7 3 12v29c0 26 2 54 0 80-3 31-14 63-36 86-25 28-57 51-93 64l2 7v35c1 6 4 10 8 14l26 19 32 20 24 12c2 0 3 1 5 3l-19-5c-19-6-37-14-54-25-9-5-19-12-26-20-6-6-7-14-7-22 1-12 1-25 4-36l-9 2 12-8 22-14c13-7 26-15 37-24 13-9 24-19 34-31a178 178 0 0 0 29-96v-65c0-8 0-15 2-23 0-5 1-10 4-14ZM278 574c5 5 4 14 0 19l-3 7c1 3 5 5 7 6 6 3 12 7 19 9 0 4-3 5-7 5-6-1-13-3-18-6-7-3-13-8-13-16 0-6 5-9 6-14 2-4 0-7-1-11 4-1 7-2 10 1ZM328 667l11 16c14 17 29 34 47 47 17 12 35 20 53 27a714 714 0 0 0 104 29c-1 1 0 2-2 3-2 2-5 2-8 2l-25-3a478 478 0 0 1-118-44c-14-8-26-20-37-32 5 20 6 41 8 61 1 15 2 31 1 47-1 12-3 23-8 34-10 22-28 41-49 54l-14 8c2-4 6-6 9-9 13-11 24-25 34-39 6-10 12-21 14-33 4-19 3-39 3-58l-3-59 2-10c-10-11-19-26-22-41Z" fill="#000"/><path d="M681 495c3 0 7 0 10 2 2 1 2 2 1 4l-9 3-24 5c-1 6-1 13-4 19-2 5-6 9-11 9s-9-3-11-7c-3-5-5-11-6-18-4 0-9 1-12-1-1-3 3-4 5-4 12-5 26-7 39-9 7-2 15-2 22-3ZM496 502c5 0 11 0 16 3l3 3c-7 2-13 4-20 4-2 9-4 17-9 25-2 3-5 6-9 5-5-1-10-4-13-9-4-5-8-11-8-18l-56 2c-2-1-6 0-6-3 3-3 8-3 12-4l33-4c19-2 38-4 57-4Z" fill="#000000"/><path d="m650 510-6 17c-4-4-6-10-9-15l15-2ZM484 513l-6 18-4-2c-5-4-8-10-12-15l18-1h4Z" fill="#fff"/><g fill="#000000"><path d="M675 381c5 0 8 4 9 8-11 3-23 8-34 13l-16 8c-7 4-14 7-22 9-5 1-9 0-13 3l-7 8c-3 3-4 7-6 12-1-1-3-2-3-4-2-5 0-11 2-16 2-6 3-12 8-17 3-4 5-8 9-10 4-3 10-4 14 0l1 6 25-14c11-4 21-8 33-6ZM481 383c14 2 32 1 44 7 9 4 13 11 18 19l-1 4c-4 3-9 4-14 2-4-2-6-6-9-8-2-2-5-2-8-3l-25-2c-12-1-24-6-36-7l-27-5-5-2c9-3 19-4 29-5 11 0 23-2 34 0Z"/><path d="M540 387c6-2 12-2 16 2 6 3 9 9 11 15 0-4 2-9 5-12 6 3 11 9 13 15 1 5 2 10 0 15s-9 8-13 5c-4-4-4-12-5-18-1 4-2 8-5 10s-7 1-9-2l-5-12-7-15-1-3Z"/></g><path d="m591 528 2 2 7 22c4 8 10 15 15 23 4 6 6 13 5 20-1 6-4 12-9 16-7 7-16 12-25 16-5 3-11 4-17 2l5-4c11-9 25-14 36-24 2-2 4-6 4-9-1-7-5-11-8-16-5-9-10-16-13-25-2-7-4-16-2-23Z" fill="#000000"/><path fill-rule="evenodd" clip-rule="evenodd" d="M603 664c-2-2-4-1-6-1a400 400 0 0 0-58 26l-5 4-1 4 4 5 4 5c6 5 13 11 21 14 5 2 12 3 16-1 5-3 8-9 10-14a375 375 0 0 0 15-36v-6Zm-14 21 4-12-51 23 12 9 10 8c3 2 8 4 11 1l6-9 1-2 7-18Z" fill="#000000"/><path d="m663 170 4 3c2 5 2 11 2 16 0 18-6 35-15 50 13-4 26-6 40-4 13 2 28 6 38 16 5 4 10 10 9 16l-6-3c-7-5-14-9-22-11-19-6-38-5-56 0l17 8c23 13 42 32 52 56 5 13 7 26 4 39s-9 26-17 36a151 151 0 0 1-51 42c-4 3-9 5-14 5l10-12c9-7 15-18 16-29 2-13 0-26-4-38-5-19-15-35-28-50 8 27 6 56-4 81-6 14-15 26-26 36-7 7-16 13-26 16-3 0-6 1-8-1l7-13c4-9 6-18 6-27 2-22-2-44-7-65l-6-18c1 20-1 39-8 57a94 94 0 0 1-61 56c-4 1-9 3-13-1 6-4 12-7 17-12 9-6 17-13 24-21l11-18c8-16 12-34 12-52-2 12-7 23-12 34-11 19-24 36-40 51-14 14-30 25-49 31-4 1-7 2-11 1l-4-2c0-7 3-13 4-19 4-16 7-32 7-48a181 181 0 0 1-56 65c-16 11-32 20-50 27a253 253 0 0 0-1 89c4 20 14 39 27 54l4 5c-6 0-9-4-13-7a97 97 0 0 1-29-46c-1 12 0 24 1 37 0 5 1 10-1 15l-4-3-11-7c-10-7-19-14-27-23-11-12-19-27-23-43l-3-6c-14-13-27-28-36-45-10-19-16-39-17-60-2-32 7-63 24-90 19-31 48-55 79-73a354 354 0 0 1 280-28c3 1 6 4 10 2a102 102 0 0 0 52-63l2-6Z" fill="#000000"/></g><g transform="translate(10 -60)"></g></g></svg>`,
    "bmad-agent-pm": `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 980 980" fill="none" shape-rendering="auto"><metadata xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/"><rdf:RDF><rdf:Description><dc:title>Lorelei</dc:title><dc:creator>Lisa Wischofsky</dc:creator><dc:source xsi:type="dcterms:URI">https://www.figma.com/community/file/1198749693280469639</dc:source><dcterms:license xsi:type="dcterms:URI">https://creativecommons.org/publicdomain/zero/1.0/</dcterms:license><dc:rights>Remix of \u201ELorelei\u201D (https://www.figma.com/community/file/1198749693280469639) by \u201ELisa Wischofsky\u201D, licensed under \u201ECC0 1.0\u201D (https://creativecommons.org/publicdomain/zero/1.0/)</dc:rights></rdf:Description></rdf:RDF></metadata><mask id="viewboxMask"><rect width="980" height="980" rx="0" ry="0" x="0" y="0" fill="#fff" /></mask><g mask="url(#viewboxMask)"><g transform="translate(10 -60)"><path fill-rule="evenodd" clip-rule="evenodd" d="M466 143c-6-10-15-19-28-20l4 6 2 4 7 13 2 2c5 12 8 24 9 37 0 7-2 13-4 20-3-17-12-30-22-42a97 97 0 0 0-38-24 106 106 0 0 0-62-5c-8 1-15 5-23 9-7 4-13 10-19 15a143 143 0 0 0-33 51c-6 15-13 30-22 44-7 12-17 23-27 32l-28 19a715 715 0 0 0-48 33c-23 20-40 47-49 77-4 15-7 31-5 46 2 8 4 15 8 22v8c-4 19-5 39 1 58a166 166 0 0 0 33 61l14 19c6 10 11 21 12 33 0 9-3 17-10 23a39 39 0 0 1-40 7l-5-3-4-2-1 2c-1 1-2 3-1 5l7 13c6 8 13 14 22 18 7 4 15 5 23 3 5-1 9-3 13-6 0 10 3 20 6 29 4 11 10 22 19 30 8 8 18 12 28 15 9 3 18 3 27 1 2-1 2-2 2-4l-3-7-1-2-8-20c18 13 39 19 61 21 14 1 29-1 42-6 3-1 7-3 8-6 2-3 0-6-1-9l-4-15-1-3c9 6 18 10 29 10 12 0 25-5 32-15l3-1a541 541 0 0 0-31-129 322 322 0 0 0-25-52l-2-6c0-15-2-32-11-44 7-11 8-25 9-37 0-10 0-20-5-29l4-1 8-1c2-1 3-4 4-6a350 350 0 0 1 30-80l7-14c2-3 2-6 3-10v-4l-2-14-1-9 20 6h10a532 532 0 0 1 153-4l7 2 5 2c2 0 5-1 6-3 3-3 4-7 5-11l3 2 9 7 7 4a62 62 0 0 0 14 1l16 16 1 1a403 403 0 0 1 54 79c4 3 9 1 11-3 7-16 8-34 5-51a126 126 0 0 0-38-66c-6-7-14-13-22-19l-42-22c-21-9-43-16-65-20-25-5-50-5-76-4 11-11 14-26 14-41 0-13-5-25-12-36ZM208 321c12-14 24-28 33-45l-16 17c-10 9-21 15-32 22l-11 7-3 1c-13 8-27 17-38 27-22 19-37 45-44 73-3 15-5 31-1 46 6-18 15-36 25-52 13-20 29-39 46-56l19-19 22-21Z" fill="#000000"/><path d="M486 236c57-2 115 18 159 56a209 209 0 0 1 73 190c-1 4-1 8-4 12l-1-3v-33a215 215 0 0 0-172-206 235 235 0 0 0-270 153c-12 37-14 78-6 116 6-2 12-2 17-2 2 1 5 1 6 3s0 3-1 4l-12 4c-14 3-27 8-37 18a63 63 0 0 0-22 45c0 12 3 24 8 35 8 13 19 24 33 31 18 10 41 13 62 7 2-1 4-2 6-1s3 4 4 6l15 30a215 215 0 0 0 72 63c28 15 59 21 90 26 3 1 8 1 10 4 1 2 0 3-2 4l-11 1a231 231 0 0 1-147-62c5 18 8 36 8 54 0 12-2 23-6 34-5 10-11 18-19 26a196 196 0 0 1-60 43c-1-1 1-2 2-3l17-14c13-12 25-23 35-38a93 93 0 0 0 17-65l-4-39-2-10-12-17c-5-10-11-20-13-31a93 93 0 0 1-96-31 81 81 0 0 1-19-51c0-12 3-23 8-34 9-16 23-29 40-36-8-31-8-62-3-93 8-40 26-77 51-108 45-54 115-87 186-88Z" fill="#000"/><path d="M541 252a214 214 0 0 1 172 206v33c-1 5-2 10-1 15-2 2-3 3-3 5-3 18-1 37 1 55 4 29 6 59 2 88-3 28-13 56-30 79-16 21-38 34-62 43-15 6-30 9-45 13-11 2-22 4-32 8 1 2 4 1 6 2 12 1 24-1 36-2-5 8-8 17-9 26-2 10 2 19 9 26 6 7 15 11 24 14 5 2 11 3 17 3 7 9 13 18 14 30 2 12-1 24-8 34-9 14-22 23-37 30-18 9-38 15-57 18a352 352 0 0 1-192-23c-18-10-38-23-48-42-4-7-8-16-6-24 18-10 33-23 47-38 8-8 14-16 19-26 4-11 6-22 6-34 0-18-3-36-8-54a235 235 0 0 0 147 62l11-1c2-1 3-2 2-4-2-3-7-3-10-4-31-5-62-11-90-26-18-10-36-22-50-37-8-8-16-17-22-26l-15-30c-1-2-2-5-4-6s-4 0-6 1a82 82 0 0 1-95-38c-5-11-8-23-8-35 1-17 9-34 22-45 10-10 23-15 37-18l12-4c1-1 2-2 1-4s-4-2-6-3c-5 0-11 0-17 2-8-38-6-79 6-116a236 236 0 0 1 270-153Z" fill="#ffffff"/><path d="m712 506 3 3 1 13 3 45c3 20 5 40 5 60 0 16-1 32-5 47-6 28-20 56-40 76a174 174 0 0 1-88 46c-1 9-4 16-4 25-1 6 2 10 5 15 8 8 18 14 28 19l18 9c-3 3-8 1-12 2-6 0-12-1-17-3-9-3-18-7-24-14-7-7-11-16-9-26 1-9 4-18 9-26-12 1-24 3-36 2-2-1-5 0-6-2 10-4 21-6 32-8 15-4 30-7 45-13 24-9 46-22 62-43 17-23 27-51 30-79 4-29 2-59-2-88-2-18-4-37-1-55 0-2 1-3 3-5ZM262 566c6 0 12 1 15 6 2 3 2 7 1 10-3 8-9 14-11 22-1 4 0 7 3 9 7 5 16 7 24 10l-2 2h-11c-6-1-12-2-17-5-5-4-9-11-7-18 2-9 9-15 12-23-7-4-14-2-20-8 3-4 8-6 13-5Z" fill="#000"/><g fill="#000000"><path d="M446 479c15-2 30 2 43 10 14 7 23 20 29 34 1 4 3 9 0 13-5-4-8-9-11-14-6-8-14-17-23-22-11-7-25-11-38-9-14 1-27 9-38 18l-12 11c-4-4-2-10 1-14 11-17 30-26 49-27ZM676 480c6 2 10 6 13 11 3 8 2 17-1 25-1 3-4 6-8 5s-5-5-4-9c0-6 2-14-2-18-2-3-7-4-10-4-8-1-17 3-24 7-12 7-21 17-28 28-1 2-2 6-4 6-3-2-1-8 0-11 4-13 14-24 26-31 6-5 13-8 21-10 7-2 14-2 21 1Z"/><path d="M644 506c6 0 10 5 12 11 2 9 0 17-4 25l30-10c-5 9-16 14-24 17-10 4-21 8-32 8-5 0-10 0-13-4 3-5 7-4 12-6-3-6-3-12-2-19 0-6 2-12 7-16 4-4 8-7 14-6ZM484 515c4-1 8 1 11 4 4 4 6 8 7 13 3 7 1 15 1 22h13c2 0 3 2 2 4-1 3-4 4-6 5-11 3-23 3-34 3-17 0-34-3-49-10-5-2-10-4-14-8l11 3c12 3 25 4 37 5-2-9-3-20 2-28 3-7 11-12 19-13Z"/></g><path d="M658 387c7 1 14 2 20 5l6 5c-8 5-18 8-28 8h-17l-16 2c-6 1-10 7-13 12-6 11-8 25-10 37-4-3-3-8-3-12 0-14 2-29 10-41 4-6 10-13 17-14 11-3 23-3 34-2ZM533 426c6-1 12 0 17 3 2 0 2 1 2 3l-8 8c-3 3-8 4-12 6l-18 3-47 3c-14 1-28 1-41 4-14 4-26 10-37 18l-9 8c-1-2-1-4 1-6 3-6 9-12 14-17 16-12 35-19 55-22l69-7c5 0 9-3 14-4Z" fill="#000000"/><path d="m591 528 2 2 7 22c4 8 10 15 15 23 4 6 6 13 5 20-1 6-4 12-9 16-7 7-16 12-25 16-5 3-11 4-17 2l5-4c11-9 25-14 36-24 2-2 4-6 4-9-1-7-5-11-8-16-5-9-10-16-13-25-2-7-4-16-2-23Z" fill="#000000"/><path d="M513 669c0 7-5 15-8 21 23-1 45 2 67-2 20-3 37-11 56-14 4 0 10-2 14 2-3 5-8 6-13 8-9 5-19 7-29 11-10 2-19 5-29 6-16 2-32 0-48-1l-21-4-10 23c-1 2-4 3-6 1v-8c3-12 10-24 16-35l7-11c3-1 5 0 4 3Z" fill="#000000"/><path d="M508 220a271 271 0 0 1 97 24c14 7 29 14 42 23 8 5 16 11 22 18l22 25c-9 4-18 3-27 2-17-2-34-4-51-3l-8-1-7-5-12-8c0 4-1 7-3 11-2 2-4 3-7 3-4-1-7-3-11-3a470 470 0 0 0-155 3h-11l-18-6c1 9 4 18 3 26-1 4-1 8-3 11-7 14-15 27-21 42-7 17-13 35-17 53 0 2-1 4-3 5l-12 2c5 9 6 20 5 30-1 12-3 26-9 36 7 9 10 21 10 33 1 19 0 37-7 55-2 4-5 9-10 11-1 1-4 1-4-1-2-4-2-9-3-13-2-15-9-29-20-40-8-7-17-14-26-19-6-2-11-4-16-8l-6-8c-12-32-16-67-12-101a285 285 0 0 1 37-113c10-16 22-30 35-43 10-9 20-17 31-23l14-5 32-11 19-2h43c23 0 44-2 67 0Z" fill="#000000"/></g><g transform="translate(10 -60)"></g></g></svg>`,
    "bmad-agent-ux-designer": `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 980 980" fill="none" shape-rendering="auto"><metadata xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/"><rdf:RDF><rdf:Description><dc:title>Lorelei</dc:title><dc:creator>Lisa Wischofsky</dc:creator><dc:source xsi:type="dcterms:URI">https://www.figma.com/community/file/1198749693280469639</dc:source><dcterms:license xsi:type="dcterms:URI">https://creativecommons.org/publicdomain/zero/1.0/</dcterms:license><dc:rights>Remix of \u201ELorelei\u201D (https://www.figma.com/community/file/1198749693280469639) by \u201ELisa Wischofsky\u201D, licensed under \u201ECC0 1.0\u201D (https://creativecommons.org/publicdomain/zero/1.0/)</dc:rights></rdf:Description></rdf:RDF></metadata><mask id="viewboxMask"><rect width="980" height="980" rx="0" ry="0" x="0" y="0" fill="#fff" /></mask><g mask="url(#viewboxMask)"><g transform="translate(10 -60)"><path d="M501 141c6-1 11 0 17 1 7 2 12 7 18 11 6 6 9 13 10 21 2-6 3-13 7-18 4-4 9-6 14-7 6-2 13-3 20-3 7 1 14 2 19 6 4 4 5 9 6 14l4 22c5-6 10-13 16-18 6-6 15-8 23-8 9 0 15 3 23 7 6 3 12 11 11 18 0 6-2 11-3 17 4-2 8-3 12-2 7 1 13 5 16 11 4 14 1 29-5 42 7-1 14 0 20 3 5 2 9 6 11 11 1 6-1 12-5 16-5 8-12 15-20 21 3 3 7 6 9 11s2 12-3 16c-3 4-8 5-12 6-13 4-26 6-39 4s-25-7-36-13l-5-6c-17 3-36 3-54 4-23 1-45 0-68-1l-51-4-43-4c-3 0-5 2-8 3-13 7-26 12-38 21l-14 13c-2 5-1 10 0 14 1 7 3 14 0 20l-11 13c-9 13-16 28-18 43-2 20 0 39 2 58 1 5-1 10-2 15l-7 8c4-1 9-3 12 1 0 4-5 7-8 9l10-2 6 2c-1 7-7 9-12 13 3 3 5 4 3 8-5 6-11 10-18 13l-7 2c-2-1-2-4-3-6l-22 6c-3 1-7 2-10 1l-5-6a203 203 0 0 1-27-123c1-23 6-46 14-68l-7-8c-4-5-5-12-7-17-3-9-4-18-1-27 2-6 6-11 11-16-3-3-7-6-9-10-3-7-2-14-2-21 1-6 3-13 8-17 5-3 11-2 17-2-3-6-7-13-5-20 1-6 6-12 10-16 6-7 14-12 24-11 9 0 17 5 25 8l-3-15c0-9 2-17 7-24 5-6 12-9 20-11 15-5 33 6 38 21 1-14 10-30 24-35 5-2 10-2 15-1 2-4 5-7 8-9 9-4 19-4 28-3 5 1 9 3 13 6 7 4 10 14 15 20 1-7 2-14 6-20 3-6 10-8 16-8Z" fill="#000000"/><path d="M495 234c28 1 56 6 84 15a201 201 0 0 1 100 65c19 25 31 55 35 86a361 361 0 0 1 2 101l-5 34-4 20c-1 2-1 2-3 2-2-4-2-8-2-12-1-15 1-29 2-44 1-24 3-48 1-72l-6-45c-7-28-20-54-40-75-18-18-40-33-63-43-22-9-44-15-67-19-18-3-36-4-54-4a277 277 0 0 0-128 29c-13 9-25 20-35 32a276 276 0 0 0-55 139c-1 24 0 47 8 70l7 15 12 1 1 3c-3 2-7 2-11 3-10 2-20 6-29 12-7 5-14 11-18 19-5 10-3 22-1 33 5 19 17 37 33 49 11 9 25 14 39 16 10 2 20 0 30-1 5 4 8 12 11 17l18 27a136 136 0 0 0 66 50c22 9 45 14 68 19l41 8 17 5v4h-12a535 535 0 0 1-67-8 255 255 0 0 1-84-33c-11-7-21-16-29-27a214 214 0 0 1-16 123c-15 27-40 48-70 57-3 1-7 2-10 1-2 0-2-1-2-3 1-3 4-5 6-6 12-8 26-14 38-23 13-11 24-23 31-38 6-15 10-32 12-49 2-13 3-26 2-40l-4-38-18-36-19 4a88 88 0 0 1-75-38 93 93 0 0 1-20-58c0-9 3-18 8-25s12-13 19-17c5-4 12-6 18-8l-9-24c-5-22-5-45-2-67a292 292 0 0 1 63-149c9-10 18-19 29-26 7-4 14-5 20-9 43-19 90-25 137-22Z" fill="#000"/><path d="M475 243a276 276 0 0 1 121 23c23 10 45 25 63 43 20 21 33 47 40 75l6 45c2 24 0 48-1 72-1 15-3 29-2 44 0 4 0 8 2 12l-1 20c-2 5-2 10-2 16-2 24-2 49-6 74-1 12-3 25-8 36-3 9-8 17-15 24-12 13-27 24-43 33-19 11-39 16-58 24-5 2-10 4-13 8 8 1 15 0 23-2-5 12-6 24-6 36 0 5-1 11 1 16 3 5 8 9 13 12l35 13c22 8 43 18 65 27 2 4 5 7 6 12 6 11 7 23 3 35-5 13-15 24-27 31-16 11-36 19-55 24a494 494 0 0 1-235-7c-20-7-40-14-58-24-14-8-29-18-40-31-6-8-11-19-12-29a122 122 0 0 0 86-107c4-24 4-49 0-73 8 11 18 20 29 27l27 14a331 331 0 0 0 124 27h12v-4l-17-5-41-8c-23-5-46-10-68-19-13-6-27-13-39-21-10-9-19-18-27-29l-18-27c-3-5-6-13-11-17-10 1-20 3-30 1-14-2-28-7-39-16a94 94 0 0 1-33-49c-2-11-4-23 1-33 4-8 11-14 18-19 9-6 19-10 29-12 4-1 8-1 11-3l-1-3-12-1-7-15c-8-23-9-46-7-70a276 276 0 0 1 54-139c10-12 22-23 35-32a277 277 0 0 1 128-30Z" fill="#ffffff"/><path d="M260 571c4 0 7 0 11 2 5 1 11 4 14 8 2 3 2 7 0 10-5 6-12 10-16 16 6 4 14 6 21 9 4 1 8 3 11 6l1 3-8-2-24-7c-4-1-8-3-9-7-1-3 1-7 3-10l15-13c-4-7-15-8-19-15ZM703 577l2 3 2 16a483 483 0 0 1-2 89c-2 11-5 23-10 33a198 198 0 0 1-106 71c-1 14-3 31-2 47l5 5c8 6 18 9 27 12a451 451 0 0 1 68 28c7 4 13 9 18 15-5 1-10-1-16-2-22-9-43-19-65-27l-35-13c-5-3-10-7-13-12-2-5-1-11-1-16 0-12 1-24 6-36-8 2-15 3-23 2 3-4 8-6 13-8 19-8 39-13 58-24 16-9 31-20 43-33 7-7 12-15 15-24 5-11 7-24 8-36 4-25 4-50 6-74 0-6 0-11 2-16Z" fill="#000"/><path d="M490 492c7 3 13 8 19 13 6 6 12 13 13 22 0 2 1 5-2 6l-4-8c2 9-3 20-12 24-6 3-13 4-19 3-9-1-17-6-23-13-4-6-6-14-4-21 1-8 5-15 11-19a90 90 0 0 0-55 14c-5 3-10 7-13 12-2 3-5 5-9 5-6 0-10-7-8-12l8-11c12-10 26-18 41-22 19-6 40-2 57 7ZM681 484c6 2 14 4 17 9 4 6 1 13-6 14 2 8 2 17-3 24-7 9-23 11-31 3-5-6-9-14-8-22 1-4 3-7 6-11-12 3-21 11-28 20-4 5-6 10-9 16l-5 1 1-6a90 90 0 0 1 39-43c8-5 17-7 27-5Z" fill="#000000"/><path d="M492 386c7 0 13 0 19 2 8 2 15 5 18 13 4 7 4 14 2 22-1 4-4 7-9 8-8 3-17 1-26-1-7-1-15-3-22-6-6-3-12-8-13-14-2-6 2-13 7-16 7-6 16-7 24-8ZM658 388c5 1 9 4 11 9 2 3 1 8 0 11-1 4-5 8-8 10-5 5-11 6-18 8-5 1-12 3-18 1-2-1-6-4-7-7-3-11 3-25 14-30 8-4 17-4 26-2Z" fill="#000000"/><path d="M607 606c0 3-2 6-4 9-4 6-11 10-18 12-5 1-9-2-13 0-4 0-8 1-12-1-2-1-2-4 0-6 3-4 8-7 12-7 4-1 7-1 10 2l1 7c5-2 7-5 11-8l13-8Z" fill="#000000"/><path d="M476 660c3 0 5 2 7 4l13 7c11 5 23 8 34 11 15 5 30 6 45 6 12 1 23 2 34 1l4 2c-18 9-41 11-61 10-23-1-46-8-66-18-6-4-13-8-14-16-1-3 1-7 4-7Z" fill="#000000"/><path d="M502 141c9 0 18 0 25 6 6 4 12 8 15 14l4 13c2-6 3-14 8-19 5-4 11-6 17-7 8-2 17-2 25-1 5 1 9 4 12 8 3 3 4 8 4 12l4 21 13-16c10-10 27-13 40-7 5 2 10 4 14 8s7 8 6 14c0 6-2 11-3 17 4-2 8-3 12-2 7 1 13 5 16 11 4 14 1 29-5 42 7-1 14 0 20 3 5 2 9 6 11 11 1 6-1 12-5 16-5 8-12 15-20 21 4 4 8 8 10 14 1 6-1 12-6 15-7 5-17 6-25 7-3 0-8 1-9-3 0-2 2-3 4-4-4-4-8-7-10-11l-5-8 1-6-7-1-20 10c-23 8-48 8-71 9-33 1-66 0-99-3l-65-6c-3 0-5 2-8 3-13 7-26 12-38 21l-14 13c-2 5-1 10 0 14 1 7 3 13 1 20l-6 6c-5 4-8 9-11 15-6 9-10 19-12 30-4 20-1 43 1 63 1 5-1 10-2 15l-7 8c4-1 9-3 12 1 0 4-5 7-8 9l10-2 6 2c-1 7-7 9-12 13l3 4c1 2 0 4-1 5-5 6-11 10-18 13-2 1-5 2-7 0s-1-5-1-7c-2 0-4 1-6-1-2-4 1-8 3-11h-6v-5l5-7c-5 2-9 3-14 1l-34-22c-2-1-5-2-6-5l-4-11a259 259 0 0 1 11-127l-7-8c-4-5-5-12-7-18-3-9-5-17-1-26 2-7 6-11 11-16-4-3-7-7-9-12-3-6-2-14-2-20 1-6 3-13 8-16s11-2 17-2c-3-6-6-12-5-19 0-6 5-12 9-16 6-8 15-13 25-12 9 0 17 5 25 8-2-5-4-10-3-15 0-9 2-17 7-24 6-8 17-12 27-12 13 0 26 9 31 22 1-15 10-30 24-35 5-2 10-2 15-1 2-4 5-7 8-9 9-4 19-4 28-3 5 1 9 3 13 6 7 4 10 14 15 20 1-7 2-14 6-20s10-8 17-8Z" fill="#000000"/></g><g transform="translate(10 -60)"></g></g></svg>`,
    "bmad-agent-architect": `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 980 980" fill="none" shape-rendering="auto"><metadata xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/"><rdf:RDF><rdf:Description><dc:title>Lorelei</dc:title><dc:creator>Lisa Wischofsky</dc:creator><dc:source xsi:type="dcterms:URI">https://www.figma.com/community/file/1198749693280469639</dc:source><dcterms:license xsi:type="dcterms:URI">https://creativecommons.org/publicdomain/zero/1.0/</dcterms:license><dc:rights>Remix of \u201ELorelei\u201D (https://www.figma.com/community/file/1198749693280469639) by \u201ELisa Wischofsky\u201D, licensed under \u201ECC0 1.0\u201D (https://creativecommons.org/publicdomain/zero/1.0/)</dc:rights></rdf:Description></rdf:RDF></metadata><mask id="viewboxMask"><rect width="980" height="980" rx="0" ry="0" x="0" y="0" fill="#fff" /></mask><g mask="url(#viewboxMask)"><g transform="translate(10 -60)"><path fill-rule="evenodd" clip-rule="evenodd" d="M412 193c18-2 36 0 54 3h1c10 2 21 4 30 8 11-5 23-8 35-8a167 167 0 0 1 78 19 134 134 0 0 1 36 30v1l6 2 3 1c8 2 16 6 23 10 18 12 34 28 50 44 13 15 26 31 32 51 6 21 4 43 0 64l16 17a192 192 0 0 1 39 50c8 16 11 34 11 51s-5 34-14 49l-11 15-17 25c-6 14-5 28-3 42l1 9 1 13a533 533 0 0 0 17 41c6 18 8 36 1 54-6 13-16 22-27 30a323 323 0 0 1-48 25c-17 9-33 21-48 34a151 151 0 0 1-17 27l-5 4c-7 12-15 22-27 28-16 8-32 8-49 9-11 0-21-1-32-4-16-3-32-11-48-18-14-6-28-13-42-17-11-3-22-5-33-1-7 2-13 7-18 12l-9 7c-7 5-14 8-22 9-15 1-31-2-46-6-13-3-26-6-38-13l-9-5-11-7c-4-1-9 0-13 1l-21 9-11 5c-12 5-24 9-37 12a59 59 0 0 1-65-38c-4-11-4-22-1-33 1-9 5-17 9-26 4-8 8-16 10-25 1-6 0-13-3-19l-13-12c-5-4-10-7-14-12-6-10-8-21-7-32 0-17 4-35 12-51 5-10 13-17 20-26a167 167 0 0 0 23-31c-1-7-3-14-6-20a507 507 0 0 0-25-51c-7-16-7-34-4-52 3-15 8-30 15-43a443 443 0 0 1 44-71l16-22 2-3 4-8a227 227 0 0 1 110-129c29-16 62-26 95-28Zm310 127c9 10 18 22 22 36 5 14 5 29 4 44l-2-3a124 124 0 0 1-13-40c-2-13-6-25-11-37ZM145 477h-1c-3 13-6 26-6 40 0 9 3 19 7 27l10 20 15 30c2-19-2-38-11-55l-5-8c-3-7-7-14-9-22-3-10-2-22 0-32Zm639 247c3 8 6 16 7 24 2 11 1 22-4 31-4 11-14 18-23 24l-19 11a319 319 0 0 0-58 39c3-7 6-15 11-22s11-13 18-18l13-8 12-7c10-7 19-16 26-27 5-7 10-15 13-23l4-24Zm-639 46-4-1c6 6 11 13 13 22 2 11-1 21-5 32l-5 11c-5 10-9 19-9 30-3 24 19 48 43 48-10-2-20-7-27-14-7-8-10-19-10-30 2-12 7-22 12-33v-2l4-6c4-10 9-20 10-30 1-7 0-14-5-19-3-3-7-4-11-6l-6-2Z" fill="#000000"/><path d="M495 231a231 231 0 0 1 219 204c1 10 2 21 0 30-1 4-1 7-4 8-3-10-3-19-4-29a220 220 0 0 0-239-205c-42 4-83 19-117 44l-17 13a221 221 0 0 0-78 164c0 23 7 43 15 64h17c3 1 4 4 2 6l-6 2c-15 1-31 7-42 17-8 9-14 19-16 31-3 15 0 32 8 45 9 15 24 27 40 33 14 5 29 7 43 5 4-1 8-2 11 0v3c-5 5-11 6-18 7-16 3-33-1-47-8a86 86 0 0 1-47-58c-4-18-1-37 9-53 8-12 20-21 34-26-7-14-10-28-12-43-2-18-2-35 0-53 1-13 4-25 8-38a227 227 0 0 1 99-122c41-28 92-43 142-41Z" fill="#000"/><path d="M535 244a220 220 0 0 1 171 200c1 10 1 19 4 29l-2 18v22c-3 4-4 9-4 14-2 8-2 15-2 23v65c0 21-3 42-11 61-4 13-10 24-18 35-10 12-21 22-34 31-11 9-24 17-37 24l-22 14-12 8 9-2c-3 11-3 24-4 36 0 8 1 16 7 22a235 235 0 0 0 81 45c6 7 11 16 13 25 1 9 0 18-4 27-6 10-14 18-23 24-13 10-28 17-43 22a417 417 0 0 1-217 11c-16-3-33-9-48-17-10-5-21-12-28-21-6-6-10-14-11-22-2-10 0-21 5-30 21-13 39-32 49-54 5-11 7-22 8-34 1-16 0-32-1-47-2-20-3-41-8-61 11 12 23 24 37 32 17 11 36 20 55 26 20 7 41 13 63 18l25 3c3 0 6 0 8-2 2-1 1-2 2-3l-17-2c-29-7-58-16-87-27-18-7-36-15-53-27-18-13-33-30-47-47l-11-16-1-1v-3c-3-2-7-1-11 0-14 2-29 0-43-5-16-6-31-18-40-33-8-13-11-30-8-45 2-12 8-22 16-31 11-10 27-16 42-17l6-2c2-2 1-5-2-6h-17c-8-21-15-41-15-64-1-14 2-27 5-41a221 221 0 0 1 73-123l17-13a230 230 0 0 1 185-39Z" fill="#ffffff"/><path d="M708 513c3 3 2 7 3 12v29c0 26 2 54 0 80-3 31-14 63-36 86-25 28-57 51-93 64l2 7v35c1 6 4 10 8 14l26 19 32 20 24 12c2 0 3 1 5 3l-19-5c-19-6-37-14-54-25-9-5-19-12-26-20-6-6-7-14-7-22 1-12 1-25 4-36l-9 2 12-8 22-14c13-7 26-15 37-24 13-9 24-19 34-31a178 178 0 0 0 29-96v-65c0-8 0-15 2-23 0-5 1-10 4-14ZM278 574c5 5 4 14 0 19l-3 7c1 3 5 5 7 6 6 3 12 7 19 9 0 4-3 5-7 5-6-1-13-3-18-6-7-3-13-8-13-16 0-6 5-9 6-14 2-4 0-7-1-11 4-1 7-2 10 1ZM328 667l11 16c14 17 29 34 47 47 17 12 35 20 53 27a714 714 0 0 0 104 29c-1 1 0 2-2 3-2 2-5 2-8 2l-25-3a478 478 0 0 1-118-44c-14-8-26-20-37-32 5 20 6 41 8 61 1 15 2 31 1 47-1 12-3 23-8 34-10 22-28 41-49 54l-14 8c2-4 6-6 9-9 13-11 24-25 34-39 6-10 12-21 14-33 4-19 3-39 3-58l-3-59 2-10c-10-11-19-26-22-41Z" fill="#000"/><path d="M665 473c7-1 15-1 22 3 6 4 10 9 11 16l17 3c-4 4-11 6-17 6-5 0-11-1-15-4l-10-8c-6-3-11-2-17 0 3 3 6 6 7 10 4 12 3 25-2 36l10-5c1 6-1 10-5 13-8 9-21 10-33 10-4-1-10-3-12-7-3-4-1-8-3-12s-1-9 0-13a70 70 0 0 1 47-48ZM457 484c27 1 52 18 64 42 2 2 3 6 1 9-3 0-5-4-7-6-6-10-14-18-23-24-10-6-21-8-32-8 6 10 9 22 8 33-1 9-5 19-12 25l9 4c-6 3-12 3-18 2-11-3-21-8-30-15-9-6-16-15-19-25-14 0-29-2-43-8 3-2 5-2 8-2l28-4c4-1 8-1 11-4 15-13 35-20 55-19Z" fill="#000000"/><path d="M496 375c10 1 20 4 27 11 3 3 5 7 6 11-11-5-22-6-33-6-6 1-12 4-17 7-23 12-43 29-66 41l-20 14-11 11c-1-5 1-10 2-14 4-10 11-17 19-24l24-17c13-9 27-19 41-26 9-4 18-8 28-8ZM701 411c-6 3-11 3-17 4-5 1-10 3-14 6-9 7-17 15-24 24-9 10-17 18-29 24l-7 2c-2 1-4 0-6 2-4 5-4 13-9 17-2 0-2-2-2-3v-13c1-5 3-12 7-16s9-4 13-8l15-10 23-18c6-5 13-10 20-13 10-3 21-3 30 2Z" fill="#000000"/><path d="M597 505h1l3 15 3 26 8 13 6 12c2 5 2 10 5 14 3 5 5 10 5 16 0 9-6 17-14 20l-19 8c-5 3-9 5-15 5-5 0-11 0-13-5-2-2 0-4 2-5l12-3 16-5 13-5c6-2 9-8 7-14l-5-8-7-17-7-19c-4-8-6-17-5-26 0-7 1-15 4-22Z" fill="#000000"/><path d="M597 674h33c4 0 8-1 11 2s4 7 2 10c-3 7-10 12-13 18l1 5c1 4 1 9-2 12-4 5-11 7-18 8l12-11v-5c-2-3-5-4-6-8-1-7 3-12 7-17-7 0-13 0-19-2-3-2-8-4-10-7-1-2 0-4 2-5Z" fill="#000000"/><path fill-rule="evenodd" clip-rule="evenodd" d="M468 196a218 218 0 0 0-234 122 323 323 0 0 0-25 186l4 19c1 3 3 6 5 6l4 1h1c5 6 12 10 20 12 12 4 26 4 38 2-3 16 1 34 7 49 5 12 13 25 23 34a67 67 0 0 0 51 14c5-1 9-4 13-8v-1l2-5h-3c-3 0-5 0-8-2-11-6-19-17-25-28-10-20-15-43-15-65 13-6 24-16 33-27l7-5 4-2c9-6 17-14 25-22 17-20 30-43 39-67a443 443 0 0 0 16-63c4-20 8-41 17-60a185 185 0 0 1 34 1l12 1c3-1 4-4 4-7 0-5-3-10-6-14a272 272 0 0 1 45 26c2 2 5 3 7 2a172 172 0 0 0 26-13l6-4 14-7c-3 5-7 12-7 18 0 3 3 5 6 5 11 1 21-1 32-4l4-1c4-1 8 2 11 4 9 9 15 22 16 34a118 118 0 0 1 0 35l-1 11-1 15-2 37c2 16 8 32 20 43 9 9 22 12 34 9 6-2 12-6 16-10 5-4 7-9 7-16l-11 4-14 4v-8c4-3 8-7 10-11l-2-9-1-7-3-23-3-25-1-7c-2-14-4-27-9-41a162 162 0 0 0-42-68c-6-4-11-7-18-9a136 136 0 0 0-39-36c-17-8-34-14-52-17-15-2-32-3-46 1l-16 5c-9-4-19-6-29-8Zm-20 115c3-8 5-17 10-25-14 1-27 3-41 6-7 13-14 27-18 41a232 232 0 0 0-10 71c-2 21-3 43-9 63 19-20 34-45 42-71 6-15 10-30 14-46 4-13 7-26 12-38v-1Z" fill="#000000"/></g><g transform="translate(10 -60)"></g></g></svg>`,
    "bmad-agent-po": `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 980 980" fill="none" shape-rendering="auto"><metadata xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/"><rdf:RDF><rdf:Description><dc:title>Lorelei</dc:title><dc:creator>Lisa Wischofsky</dc:creator><dc:source xsi:type="dcterms:URI">https://www.figma.com/community/file/1198749693280469639</dc:source><dcterms:license xsi:type="dcterms:URI">https://creativecommons.org/publicdomain/zero/1.0/</dcterms:license><dc:rights>Remix of \u201ELorelei\u201D (https://www.figma.com/community/file/1198749693280469639) by \u201ELisa Wischofsky\u201D, licensed under \u201ECC0 1.0\u201D (https://creativecommons.org/publicdomain/zero/1.0/)</dc:rights></rdf:Description></rdf:RDF></metadata><mask id="viewboxMask"><rect width="980" height="980" rx="0" ry="0" x="0" y="0" fill="#fff" /></mask><g mask="url(#viewboxMask)"><g transform="translate(10 -60)"><path fill-rule="evenodd" clip-rule="evenodd" d="M558 223a340 340 0 0 0-141 0h-5c-23-1-46 3-67 12-23 10-42 25-59 43-27 30-47 67-61 104a538 538 0 0 0-26 96c-13 34-24 68-33 103-7 27-12 55-12 82 0 19 2 37 8 55 6 16 15 32 29 42l5 3 3 2v1c5 24 9 47 16 71l1 4 4 14c1 2 4 1 5-1l1-7-1-3a822 822 0 0 1-2-69c3 16 9 32 17 47l15 19a38 38 0 0 0 17 12c2 0 4 1 6-1l-1-9-1-6 2 1c12 8 25 15 40 17h20c7 0 13-3 20-5 26-5 53-8 79-11a417 417 0 0 1 125 4h1c8 7 17 10 28 12 16 3 33 3 49 0 4-1 10-2 14 0l2 1c2 1 3 3 6 2 5-1 9-7 12-11 6-10 10-22 13-33v-1l2 9c2 6 3 13 3 19v17c5 0 8-2 11-5 5-4 8-10 10-16 3-13 5-25 6-38a841 841 0 0 0 0-45l2 8c3 17 6 34 4 51l-8 26-1 3-2 4c3 0 5-3 7-4 6-7 9-16 11-25 3-8 4-17 3-26 0-20-3-38-7-58v-1l-1-5c-3-16-6-32-6-48l2-16 1-10v-1l8 21 2 7c1 1 3 2 5 1l2-7 1-2c5-17 7-34 8-51a224 224 0 0 0-5-47c4 17 6 34 7 51v1c0 16 0 31-2 46l3-2v-2c6-11 8-24 8-36 1-14 1-29-1-43l-8-36-2-8a463 463 0 0 1-13-120l-1-27-3-1-1-25 1-6 1-2c1-4 6-7 10-5 4 3 4 7 4 11v17a2790 2790 0 0 1 3 54c4-5 7-12 9-18 6-18 6-38 4-56-2-14-7-27-15-38-9-14-22-26-35-37-16-14-35-26-55-35l-2-1-7-4 12 4 3 1c18 6 38 13 54 23 11 7 19 16 28 25l4 6 2 2h1c0-7-4-14-8-19-5-8-12-15-20-20-12-10-27-16-41-22-33-13-68-20-102-25l-11-2-14-2ZM191 541v-1c-11 38-22 76-24 115-1 22 2 44 9 65 5 12 12 24 22 33a906 906 0 0 1-9-193l1-9 1-10Z" fill="#000000"/><path d="M495 234c28 1 56 6 84 15a201 201 0 0 1 100 65c19 25 31 55 35 86a361 361 0 0 1 2 101l-5 34-4 20c-1 2-1 2-3 2-2-4-2-8-2-12-1-15 1-29 2-44 1-24 3-48 1-72l-6-45c-7-28-20-54-40-75-18-18-40-33-63-43-22-9-44-15-67-19-18-3-36-4-54-4a277 277 0 0 0-128 29c-13 9-25 20-35 32a276 276 0 0 0-55 139c-1 24 0 47 8 70l7 15 12 1 1 3c-3 2-7 2-11 3-10 2-20 6-29 12-7 5-14 11-18 19-5 10-3 22-1 33 5 19 17 37 33 49 11 9 25 14 39 16 10 2 20 0 30-1 5 4 8 12 11 17l18 27a136 136 0 0 0 66 50c22 9 45 14 68 19l41 8 17 5v4h-12a535 535 0 0 1-67-8 255 255 0 0 1-84-33c-11-7-21-16-29-27a214 214 0 0 1-16 123c-15 27-40 48-70 57-3 1-7 2-10 1-2 0-2-1-2-3 1-3 4-5 6-6 12-8 26-14 38-23 13-11 24-23 31-38 6-15 10-32 12-49 2-13 3-26 2-40l-4-38-18-36-19 4a88 88 0 0 1-75-38 93 93 0 0 1-20-58c0-9 3-18 8-25s12-13 19-17c5-4 12-6 18-8l-9-24c-5-22-5-45-2-67a292 292 0 0 1 63-149c9-10 18-19 29-26 7-4 14-5 20-9 43-19 90-25 137-22Z" fill="#000"/><path d="M475 243a276 276 0 0 1 121 23c23 10 45 25 63 43 20 21 33 47 40 75l6 45c2 24 0 48-1 72-1 15-3 29-2 44 0 4 0 8 2 12l-1 20c-2 5-2 10-2 16-2 24-2 49-6 74-1 12-3 25-8 36-3 9-8 17-15 24-12 13-27 24-43 33-19 11-39 16-58 24-5 2-10 4-13 8 8 1 15 0 23-2-5 12-6 24-6 36 0 5-1 11 1 16 3 5 8 9 13 12l35 13c22 8 43 18 65 27 2 4 5 7 6 12 6 11 7 23 3 35-5 13-15 24-27 31-16 11-36 19-55 24a494 494 0 0 1-235-7c-20-7-40-14-58-24-14-8-29-18-40-31-6-8-11-19-12-29a122 122 0 0 0 86-107c4-24 4-49 0-73 8 11 18 20 29 27l27 14a331 331 0 0 0 124 27h12v-4l-17-5-41-8c-23-5-46-10-68-19-13-6-27-13-39-21-10-9-19-18-27-29l-18-27c-3-5-6-13-11-17-10 1-20 3-30 1-14-2-28-7-39-16a94 94 0 0 1-33-49c-2-11-4-23 1-33 4-8 11-14 18-19 9-6 19-10 29-12 4-1 8-1 11-3l-1-3-12-1-7-15c-8-23-9-46-7-70a276 276 0 0 1 54-139c10-12 22-23 35-32a277 277 0 0 1 128-30Z" fill="#ffffff"/><path d="M260 571c4 0 7 0 11 2 5 1 11 4 14 8 2 3 2 7 0 10-5 6-12 10-16 16 6 4 14 6 21 9 4 1 8 3 11 6l1 3-8-2-24-7c-4-1-8-3-9-7-1-3 1-7 3-10l15-13c-4-7-15-8-19-15ZM703 577l2 3 2 16a483 483 0 0 1-2 89c-2 11-5 23-10 33a198 198 0 0 1-106 71c-1 14-3 31-2 47l5 5c8 6 18 9 27 12a451 451 0 0 1 68 28c7 4 13 9 18 15-5 1-10-1-16-2-22-9-43-19-65-27l-35-13c-5-3-10-7-13-12-2-5-1-11-1-16 0-12 1-24 6-36-8 2-15 3-23 2 3-4 8-6 13-8 19-8 39-13 58-24 16-9 31-20 43-33 7-7 12-15 15-24 5-11 7-24 8-36 4-25 4-50 6-74 0-6 0-11 2-16Z" fill="#000"/><path d="M490 492c7 3 13 8 19 13 6 6 12 13 13 22 0 2 1 5-2 6l-4-8c2 9-3 20-12 24-6 3-13 4-19 3-9-1-17-6-23-13-4-6-6-14-4-21 1-8 5-15 11-19a90 90 0 0 0-55 14c-5 3-10 7-13 12-2 3-5 5-9 5-6 0-10-7-8-12l8-11c12-10 26-18 41-22 19-6 40-2 57 7ZM681 484c6 2 14 4 17 9 4 6 1 13-6 14 2 8 2 17-3 24-7 9-23 11-31 3-5-6-9-14-8-22 1-4 3-7 6-11-12 3-21 11-28 20-4 5-6 10-9 16l-5 1 1-6a90 90 0 0 1 39-43c8-5 17-7 27-5Z" fill="#000000"/><path d="M503 394c7 0 14 2 19 6 4 2 7 4 8 8 1 2 0 5-2 6-5 1-10-2-14-3l-9-1c-13-1-26 1-39 4a169 169 0 0 0-60 31c-4 2-9 5-14 4-3 0-3-4-2-7 1-6 7-11 12-16 10-9 23-15 35-20 20-9 44-14 66-12ZM659 396c7-2 14-1 20 3 4 3 8 6 9 11 1 3 1 6-2 7s-7 1-10-1c-5-3-9-6-15-6-5 0-10 1-14 3-8 4-16 11-20 19l-6 9h-3v-6c2-8 7-16 13-22 7-8 17-15 28-17Z" fill="#000000"/><path d="M607 606c0 3-2 6-4 9-4 6-11 10-18 12-5 1-9-2-13 0-4 0-8 1-12-1-2-1-2-4 0-6 3-4 8-7 12-7 4-1 7-1 10 2l1 7c5-2 7-5 11-8l13-8Z" fill="#000000"/><path d="M478 678c3-1 5 0 5 2 0 3-3 6-6 7-3-3-2-7 1-9ZM503 690l36 7 30 2c7 1 13 0 19 2-1 2-3 3-6 4a158 158 0 0 1-74-6c-3-1-7-3-8-6-1-2 1-4 3-3Z" fill="#000000"/><path fill-rule="evenodd" clip-rule="evenodd" d="M686 525h37a1149 1149 0 0 0 13 1c7 0 13 1 17 6 3 3 3 7 0 9-4 4-10 4-16 3 2 11 1 21-5 31-4 6-10 9-17 12-14 7-30 11-45 12-9 1-17 0-24-2-7-1-15-3-21-7a35 35 0 0 1-14-24l-2-4-11-2h-1a81 81 0 0 0-23 1h-4l-15 2-2 3-2 4-1 4v3c-2 10-8 18-16 23-9 6-21 9-32 11a183 183 0 0 1-83-10c-6-4-12-8-15-15-4-8-4-17-2-25h-4l-9-1c-3-1-4-3-3-6 2-4 8-6 12-8 6-2 12-4 19-4l55-7c24-3 48-3 72 1l9 4 7 3h3l9 2 23-1 4-1c3 1 5-2 8-4l5-4c7-3 15-4 22-5l6-1 32-3 14-1Zm38 18v8c0 4 0 10-2 14-1 4-4 6-7 8-13 6-27 10-42 12-11 2-22 0-33-3-9-2-16-9-18-18-2-4-2-9-2-13v-3a1133 1133 0 0 0 37-2l17-2a258 258 0 0 1 40-1h10Zm-197 8h-10c-13-1-27 0-40 1l-19 2a1435 1435 0 0 1-41 5l1 8 1 11c1 6 6 8 10 11a86 86 0 0 0 29 8c21 3 41 4 61-3 8-3 15-7 19-14 4-9 4-20 3-29h-14Z" fill="#000000"/><path d="M492 216c35 0 70 7 103 17 23 6 45 14 66 24 23 12 45 25 63 44 15 13 27 28 35 46 3 8 5 17 6 26 1 13 0 26-2 39-2 10-6 22-13 30l-2-6c0-20-5-40-12-59 1 19-3 40-15 55-4 4-8 5-12 7s-9 2-13 2c-7-1-15-4-22-7-2-2-5-3-6-6-4-13-5-27-9-40l-6-17c-2 10-4 19-8 28-3 11-8 21-15 30l-8 7-3-14-4-17c-5-21-14-42-26-61v29c-2 16-3 31-10 45-3 7-4 14-10 18-8 4-18 5-27 5-13 0-28 2-41-1-6-2-8-7-11-12l-14-31-11-20c-2 22-2 43-1 64-1 2 0 4-2 5-1 2-3 1-5 0-9-4-16-11-23-18-9-12-19-24-25-37l2 17c3 12 7 24 12 35l2 8-5-2c-7-5-12-12-17-19-7-12-11-27-12-41-5 19-7 39-8 59l-2 10c-1 3-3 4-6 5l-33 5h-11a670 670 0 0 0 13 152l15 61c1 3 0 5-2 7-15-8-26-23-36-38v63l-3 6a245 245 0 0 1-64-94l-6-16a397 397 0 0 1-27-151c1-40 9-80 26-116a217 217 0 0 1 76-91l31-17c11-4 22-9 34-10 10-1 21-3 31 0 4 1 8-1 12-2 20-4 41-6 61-6Z" fill="#000000"/></g><g transform="translate(10 -60)"></g></g></svg>`,
    "bmad-agent-dev": `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 980 980" fill="none" shape-rendering="auto"><metadata xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/"><rdf:RDF><rdf:Description><dc:title>Lorelei</dc:title><dc:creator>Lisa Wischofsky</dc:creator><dc:source xsi:type="dcterms:URI">https://www.figma.com/community/file/1198749693280469639</dc:source><dcterms:license xsi:type="dcterms:URI">https://creativecommons.org/publicdomain/zero/1.0/</dcterms:license><dc:rights>Remix of \u201ELorelei\u201D (https://www.figma.com/community/file/1198749693280469639) by \u201ELisa Wischofsky\u201D, licensed under \u201ECC0 1.0\u201D (https://creativecommons.org/publicdomain/zero/1.0/)</dc:rights></rdf:Description></rdf:RDF></metadata><mask id="viewboxMask"><rect width="980" height="980" rx="0" ry="0" x="0" y="0" fill="#fff" /></mask><g mask="url(#viewboxMask)"><g transform="translate(10 -60)"><path d="M528 244c41 6 80 22 113 47 28 21 50 49 65 81 13 28 20 60 19 91-1 15-3 30-8 44h-2l1-21c1-30-2-59-13-87-10-30-28-57-50-79-42-40-98-62-156-63a243 243 0 0 0-196 94 207 207 0 0 0-40 139l2 25c8 0 19 0 25 7l-3 3-17 1c-12 1-24 5-33 13a64 64 0 0 0-17 39c-5 32 12 65 39 83 16 10 36 15 55 9 4-2 9-5 14-3 3 1 4 4 5 7a251 251 0 0 0 90 100c8 7 18 13 28 18 18 8 38 14 57 19l32 8c5 1 9 1 13 3l-4 1c-25 2-48-3-72-10-12-3-23-7-34-12a306 306 0 0 1-84-63l2 28c1 17 0 35-6 52-4 12-11 24-19 34-10 10-22 19-34 26-10 7-21 14-32 18l-16 5 9-9 31-20 22-17a95 95 0 0 0 32-56c2-14 2-28 2-43v-27c-10-14-22-29-27-46-17 8-38 7-55-1-17-7-32-19-43-33-12-17-19-36-21-56s2-40 15-56c9-10 22-18 35-21-4-14-6-29-6-44a234 234 0 0 1 83-173 249 249 0 0 1 199-55Z" fill="#000"/><path d="M653 320c22 22 40 49 50 79 11 28 14 57 13 87l-1 21-5 15-2 13 2 56c0 21 1 42-1 63l-3 47c-2 16-7 31-14 45-11 18-26 33-44 44-13 8-27 12-41 16l-38 11-17 3c0 1 1 2 3 2 8 5 17 5 26 4-3 7-4 14-2 22 3 7 11 11 17 14 12 6 24 7 36 9 7 6 14 14 16 24 2 8 2 16-2 23-5 10-14 18-24 23-13 8-27 14-42 18a468 468 0 0 1-222-1c-17-4-33-9-48-17-12-6-23-13-32-22-5-7-9-14-10-23 11-4 22-11 32-18 12-7 24-16 34-26 8-10 15-22 19-34 6-17 7-35 6-52l-2-28 22 23c19 15 40 30 62 40 11 5 22 9 34 12 24 7 47 12 72 10l4-1c-4-2-8-2-13-3l-32-8c-19-5-39-11-57-19l-29-17c-11-9-23-17-33-27a251 251 0 0 1-56-74c-1-3-2-6-5-7-5-2-10 1-14 3-19 6-39 1-55-9a88 88 0 0 1-39-83c1-14 7-28 17-39 9-8 21-12 33-13l17-1 3-3c-6-7-17-7-25-7l-2-25a207 207 0 0 1 40-139 243 243 0 0 1 196-94c58 1 114 23 156 63Z" fill="#ffffff"/><path d="M710 522c3 0 3 4 4 6 3 11 4 23 5 34l2 21c1 22 2 43 1 65-1 21-1 44-5 65a136 136 0 0 1-80 99c-15 7-31 11-48 13v15c1 3 3 4 5 6 12 6 23 8 36 11 12 3 24 5 36 11-3 3-7 4-11 4-7 1-15-1-23-1-12-2-24-3-36-9-6-3-14-7-17-14-2-8-1-15 2-22-9 1-18 1-26-4-2 0-3-1-3-2l17-3 38-11c14-4 28-8 41-16 18-11 33-26 44-44 7-14 12-29 14-45l3-47c2-21 1-42 1-63l-2-56 2-13ZM252 549c8 0 17 1 23 7 5 4 10 9 12 15 1 3 0 6-2 8l-13 8c-7 6-7 19 0 25 6 5 14 8 21 11 2 0 5 1 6 3-1 2-3 3-5 3-10 0-20-3-28-9-5-3-8-8-9-13-2-8-2-17 4-24 4-6 11-9 18-12-4-5-7-11-14-13-7-3-15-3-22-5l9-4Z" fill="#000"/><path d="M681 473c6 2 11 6 14 12 2 2 3 6 2 9-2 4-7 6-11 5-5-1-6-6-11-9-6-4-12-4-19-2 3 2 6 4 7 8 4 7 4 17 2 25-2 6-5 12-11 15-6 2-13 0-16-5-5-6-6-15-5-23l-11 20c-1 3-1 6-4 8-2-7 0-13 2-19 6-17 19-31 34-40 8-4 18-6 27-4ZM445 484c31-4 63 14 76 42 2 2 3 6 1 9-3-1-5-4-7-7-5-8-11-14-19-20 1 5 2 10 1 16-1 8-5 17-12 21-6 4-13 3-18 0-7-5-10-12-11-20-1-9 1-20 7-28-19 2-37 8-52 20l-7 4c-4 1-7-1-8-4-2-3-1-8 2-10 13-13 29-21 47-23Z" fill="#000000"/><path d="M658 387c7 1 14 2 20 5l6 5c-8 5-18 8-28 8h-17l-16 2c-6 1-10 7-13 12-6 11-8 25-10 37-4-3-3-8-3-12 0-14 2-29 10-41 4-6 10-13 17-14 11-3 23-3 34-2ZM533 426c6-1 12 0 17 3 2 0 2 1 2 3l-8 8c-3 3-8 4-12 6l-18 3-47 3c-14 1-28 1-41 4-14 4-26 10-37 18l-9 8c-1-2-1-4 1-6 3-6 9-12 14-17 16-12 35-19 55-22l69-7c5 0 9-3 14-4Z" fill="#000000"/><path d="M609 602c1 9-4 16-9 23-4 3-9 6-15 6s-13-3-19-5c-4-2-8-3-11-6l5-4c9-1 17 3 25 4 4 0 7-3 9-6 5-5 9-10 15-12Z" fill="#000000"/><path d="M476 660c3 0 5 2 7 4l13 7c11 5 23 8 34 11 15 5 30 6 45 6 12 1 23 2 34 1l4 2c-18 9-41 11-61 10-23-1-46-8-66-18-6-4-13-8-14-16-1-3 1-7 4-7Z" fill="#000000"/><path d="M593 164c7 0 15 1 22 4l9 5c-1 4-4 4-6 6l-33 14c-14 7-28 16-40 26a169 169 0 0 1 139 50 123 123 0 0 1 29 130c-9 26-28 50-52 65-4 3-8 3-13 3l-1-2c2-15 0-29-3-44-4-26-14-50-30-71 4 21 4 43-1 64-4 20-13 42-28 57-4 4-9 9-14 10-2 0-6 1-6-1l2-16c2-11 2-22 2-34a99 99 0 0 1-57 50l-9-2c-1-4 0-8 1-13a309 309 0 0 0 7-75c-10 20-26 37-43 52-11 9-23 18-36 24-8 4-16 8-25 8-5 0-9-1-13-3a168 168 0 0 0 5-55c-1 7-3 15-6 22-3 9-8 17-14 25l-8 6c-2 0-3 1-4-1 1-5 4-9 6-13 7-14 11-29 12-44a273 273 0 0 1-42 67c-2 1-2 3-2 4l-3 42v46c0 4 1 9-1 12-2 2-5 2-8 3-9 2-17-1-25-4s-15-8-21-15c-6-6-11-13-15-21l-7-6a138 138 0 0 1-51-111c0-27 8-53 19-77a254 254 0 0 1 181-131c17-2 36-3 53 1l16-17a151 151 0 0 1 114-40Z" fill="#000000"/></g><g transform="translate(10 -60)"></g></g></svg>`
  };

  // src/model.ts
  var SCAN_ROOTS = [
    "_bmad-output/planning-artifacts",
    "_bmad-output/implementation-artifacts",
    "_bmad-output",
    "docs"
  ];
  var STAGES = [
    { id: "analysis", label: "Analysis", hint: "Briefs and research" },
    { id: "planning", label: "Planning", hint: "PRD" },
    { id: "solutioning", label: "Solutioning", hint: "UX, architecture, epics" },
    { id: "implementation", label: "Implementation", hint: "Stories in flight" },
    { id: "done", label: "Done", hint: "Completed stories and retrospectives" }
  ];
  var PERSONA_DEFS = [
    { id: "madchamber", name: "Penny", role: "Chief of Staff", skill: "bmad", pronouns: "it/its", ageGroup: "adult", emotion: "focused", color: "#8B5CF6", bio: "Chief of Staff. Routes work to the right specialist.", enabled: true },
    { id: "mary", name: "Mary", role: "Analyst", skill: "bmad-agent-analyst", pronouns: "she/her", ageGroup: "adult", emotion: "curious", color: "#2563EB", bio: "Analyst. Briefs, research, discovery.", enabled: true },
    { id: "john", name: "John", role: "PM", skill: "bmad-agent-pm", pronouns: "he/him", ageGroup: "adult", emotion: "stern", color: "#0F766E", bio: "Product manager. PRD and acceptance criteria.", enabled: true },
    { id: "sally", name: "Sally", role: "UX Designer", skill: "bmad-agent-ux-designer", pronouns: "she/her", ageGroup: "young-adult", emotion: "cheerful", color: "#DB2777", bio: "UX designer. Flows, screens, interaction.", enabled: true },
    { id: "winston", name: "Winston", role: "Architect", skill: "bmad-agent-architect", pronouns: "he/him", ageGroup: "senior", emotion: "calm", color: "#475569", bio: "Architect. Modules, seams, data, failure modes.", enabled: true },
    { id: "sofia", name: "Sofia", role: "PO", skill: "bmad-agent-po", pronouns: "she/her", ageGroup: "adult", emotion: "focused", color: "#D97706", bio: "Product owner. Epics, story slicing, sprint status.", enabled: true },
    { id: "amelia", name: "Amelia", role: "Dev", skill: "bmad-agent-dev", pronouns: "they/them", ageGroup: "young-adult", emotion: "determined", color: "#16A34A", bio: "Developer. Builds stories and verifies them.", enabled: true }
  ];
  var PRONOUN_GROUPS = ["he/him", "she/her", "they/them", "ze/zir", "it/its", "we/us"];
  var AGE_GROUPS = ["child", "teen", "young-adult", "adult", "middle-aged", "senior"];
  var EMOTIONS = ["calm", "cheerful", "stern", "playful", "focused", "warm", "blunt", "curious", "determined"];
  function poolAvatarFor(id, pronouns, ageGroup, groupSizes) {
    const dir = pronouns.replace("/", "-");
    const n = Math.max(1, groupSizes[`${dir}/${ageGroup}`] ?? 6);
    let h2 = 0;
    for (const ch of id) h2 = h2 * 33 + ch.charCodeAt(0) >>> 0;
    return `assets/avatars/pool/${dir}/${ageGroup}-${String(h2 % n + 1).padStart(3, "0")}.svg`;
  }
  var WORKFLOWS = [
    {
      id: "annoyed",
      label: "Annoyed: just build it",
      skill: "annoyed",
      prompt: "Use the annoyed skill. Skip ALL planning \u2014 no brief, PRD, architecture, epics, no option menus. Scope in one sentence, build it now:\n\n"
    },
    {
      id: "fast-lane",
      label: "Fast Lane build",
      skill: "bmad-build",
      prompt: "Use the BMAD Fast Lane (bmad-build) for this small change. Keep scope minimal, build it, and verify it:\n\n"
    },
    {
      id: "build-auto",
      label: "Build auto",
      skill: "bmad-build-auto",
      prompt: "Use bmad-build-auto to build the next ready BMAD story end to end, then run bmad-code-review on it:\n\n"
    },
    {
      id: "analyze",
      label: "Analyze",
      skill: "bmad-agent-analyst",
      prompt: "Use the BMAD Analyst (Mary, bmad-agent-analyst) in Analysis phase. Produce or refresh the product brief / research artifact under _bmad-output/planning-artifacts/:\n\n"
    },
    {
      id: "plan",
      label: "Plan (PRD)",
      skill: "bmad-agent-pm",
      prompt: "Use the BMAD PM (John, bmad-agent-pm) in Planning phase. Produce or refresh the PRD under _bmad-output/planning-artifacts/:\n\n"
    },
    {
      id: "design",
      label: "Design + Solutioning",
      skill: "bmad-agent-architect",
      prompt: "Use BMAD Solutioning: Sally (bmad-agent-ux-designer) for UX if needed, then Winston (bmad-agent-architect) for architecture, under _bmad-output/planning-artifacts/:\n\n"
    },
    {
      id: "stories",
      label: "Epics + Stories",
      skill: "bmad-agent-po",
      prompt: "Use the BMAD PO (Sofia, bmad-agent-po) to break the plan into epics and stories, update sprint-status, under _bmad-output/:\n\n"
    },
    {
      id: "review",
      label: "Code review",
      skill: "bmad-code-review",
      prompt: "Use bmad-code-review to review this BMAD story/change against its story file and acceptance criteria:\n\n"
    },
    {
      id: "retro",
      label: "Retrospective",
      skill: "bmad-retrospective",
      prompt: "Use bmad-retrospective for this completed BMAD epic/story. Record lessons in _bmad-output/implementation-artifacts/:\n\n"
    },
    {
      id: "setup",
      label: "Set up BMAD\u2026",
      skill: "bmad",
      prompt: "Set up BMAD in this project. Steps: 1) madchamber_status to check for _bmad/. 2) If missing, call madchamber_install_bmad. 3) Run bmad setup once via the bmad agent. 4) Report modules/versions from madchamber_status.\n\n"
    }
  ];
  var EXAMPLE_FILES = [
    {
      path: "_bmad-output/planning-artifacts/product-brief-example.md",
      content: "# Example: Launch Pad Brief\n\nGoal: show what a BMAD board looks like. This is packaged demo data, not your project.\n"
    },
    {
      path: "_bmad-output/planning-artifacts/prd-example.md",
      content: "# Example PRD\n\n## Requirements\n\n- Board shows every stage.\n- Stories carry sprint status.\n"
    },
    {
      path: "_bmad-output/planning-artifacts/ux-example.md",
      content: "# Example UX\n\nFlows for the demo board.\n"
    },
    {
      path: "_bmad-output/planning-artifacts/architecture.md",
      content: "# Example Architecture\n\nSingle panel, files capability only.\n"
    },
    {
      path: "_bmad-output/planning-artifacts/epics.md",
      content: "# Example Epics\n\nEpic 1: Boards.\n"
    },
    {
      path: "_bmad-output/implementation-artifacts/sprint-status.yaml",
      content: "development_status:\n  1-1-login: done\n  1-2-search: in-progress\n  2-1-billing: backlog\n"
    },
    {
      path: "_bmad-output/implementation-artifacts/1-1-login.md",
      content: "# Story 1.1 Login\n\n- [x] Form\n- [x] Session\n"
    },
    {
      path: "_bmad-output/implementation-artifacts/1-2-search.md",
      content: "# Story 1.2 Search\n\n- [x] Index\n- [ ] Results UI\n"
    },
    {
      path: "_bmad-output/implementation-artifacts/2-1-billing.md",
      content: "# Story 2.1 Billing\n\n- [ ] Checkout\n- [ ] Receipts\n- [ ] Webhooks\n"
    },
    {
      path: "_bmad-output/implementation-artifacts/qa-test-plan.md",
      content: "# Example QA Test Plan\n\nRelease gate checks for the demo board.\n"
    }
  ];
  function parseFrontmatter(content) {
    if (!content.startsWith("---")) return {};
    const end = content.indexOf("\n---", 3);
    if (end < 0) return {};
    const out = {};
    for (const line of content.slice(3, end).split("\n")) {
      const m = /^([A-Za-z0-9_-]+):\s*(.*)$/.exec(line.trim());
      if (m) out[m[1]] = m[2].replace(/^["']|["']$/g, "").trim();
    }
    return out;
  }
  function countTasks(content) {
    let done = 0;
    let total = 0;
    for (const m of content.matchAll(/^\s*-\s+\[( |x|X)\]\s+/gm)) {
      total++;
      if (m[1].toLowerCase() === "x") done++;
    }
    return { done, total };
  }
  function parseSprintStatus(content) {
    const start = content.search(/^development_status:\s*$/m);
    if (start < 0) return {};
    const block = content.slice(start).split("\n").slice(1);
    const out = {};
    for (const line of block) {
      const m = /^(\s{2,})([\w-]+):\s*(\S+)\s*$/.exec(line);
      if (!m) {
        if (line.trim() && !line.startsWith(" ")) break;
        continue;
      }
      out[m[2]] = m[3];
    }
    return out;
  }
  function normalizeStatus(raw) {
    const s = (raw ?? "").toLowerCase().replace(/_/g, "-");
    if (["done", "completed", "complete"].includes(s)) return "done";
    if (["review", "in-review", "code-review"].includes(s)) return "review";
    if (["in-progress", "inprogress", "doing", "active"].includes(s)) return "in-progress";
    if (["ready", "ready-for-dev", "todo", "to-do"].includes(s)) return "ready";
    if (["backlog", "draft", "created", "proposed"].includes(s)) return "backlog";
    return "unknown";
  }
  function base(path) {
    return path.split("/").pop() ?? path;
  }
  function kindOf(path) {
    const f = base(path).toLowerCase();
    if (/sprint-status/.test(f)) return "sprint";
    if (/retro/.test(f)) return "retro";
    if (/^epics?(\.|-|_)/.test(f) || /epics?\.md$/.test(f)) return "epics";
    if (/prd|product-requirements/.test(f)) return "prd";
    if (/architecture/.test(f)) return "architecture";
    if (/ux|design/.test(f)) return "ux";
    if (/brief|research|discovery|brainstorm/.test(f)) return "brief";
    if (/qa|test-plan|e2e/.test(f)) return "qa";
    if (/^\d+-\d+-/.test(f) || /[/\\]stories[/\\]/.test(f) || /story/.test(f)) return "story";
    return "other";
  }
  function stageOf(kind, status) {
    if (kind === "retro") return "done";
    if (status === "done" && (kind === "story" || kind === "qa")) return "done";
    switch (kind) {
      case "brief":
        return "analysis";
      case "prd":
        return "planning";
      case "ux":
      case "architecture":
      case "epics":
        return "solutioning";
      case "sprint":
      case "story":
      case "qa":
        return "implementation";
      default:
        return "planning";
    }
  }
  function titleOf(path, content, fm) {
    if (fm.title) return fm.title;
    const h2 = /^#\s+(.+)$/m.exec(content);
    if (h2) return h2[1].trim();
    return base(path).replace(/\.(md|ya?ml)$/i, "").replace(/^\d+-\d+-/, "").split(/[-_]/).filter(Boolean).map((w) => w[0].toUpperCase() + w.slice(1)).join(" ");
  }
  function storyKeyOf(path, fm) {
    const fromFm = fm.story_id ?? fm.storyId ?? fm.id;
    if (fromFm) return fromFm;
    const m = /^(\d+-\d+)(?:-|$|\.)/.exec(base(path));
    return m ? m[1] : null;
  }
  function buildBoard(files) {
    const sprintFile = files.find((f) => kindOf(f.path) === "sprint");
    const sprint = sprintFile ? parseSprintStatus(sprintFile.content) : {};
    const cards2 = [];
    const seenPaths = /* @__PURE__ */ new Set();
    for (const f of files) {
      if (seenPaths.has(f.path)) continue;
      seenPaths.add(f.path);
      if (!/\.(md|ya?ml)$/i.test(f.path)) continue;
      const kind = kindOf(f.path);
      const fm = parseFrontmatter(f.content);
      const key = storyKeyOf(f.path, fm);
      const sprintRaw = key ? sprint[key] ?? Object.entries(sprint).find(([k]) => k === key || k.startsWith(`${key}-`))?.[1] : void 0;
      const status = normalizeStatus(sprintRaw ?? fm.status ?? fm.state) === "unknown" && kind !== "story" ? "unknown" : normalizeStatus(sprintRaw ?? fm.status ?? fm.state);
      const tasks = countTasks(f.content);
      cards2.push({
        path: f.path,
        title: titleOf(f.path, f.content, fm),
        kind,
        stage: stageOf(kind, status),
        status,
        tasksDone: tasks.done,
        tasksTotal: tasks.total,
        storyKey: key
      });
    }
    const order = { analysis: 0, planning: 1, solutioning: 2, implementation: 3, done: 4 };
    cards2.sort(
      (a, b) => order[a.stage] - order[b.stage] || (a.storyKey ?? "").localeCompare(b.storyKey ?? "") || a.title.localeCompare(b.title)
    );
    return {
      cards: cards2,
      setup: {
        hasBmad: files.some((f) => f.path.startsWith("_bmad/")),
        hasOutput: files.some((f) => f.path.startsWith("_bmad-output/")),
        hasSprintStatus: !!sprintFile
      }
    };
  }
  var TAG_STOPWORDS = /* @__PURE__ */ new Set(["example", "with", "from", "this", "that", "story", "epic", "demo"]);
  function deriveTags(card) {
    const tags = /* @__PURE__ */ new Set([card.stage, card.kind]);
    if (card.status !== "unknown") tags.add(card.status);
    const epic = /^(\d+)-\d+$/.exec(card.storyKey ?? "");
    if (epic) tags.add(`epic-${epic[1]}`);
    for (const w of card.title.toLowerCase().split(/[^a-z0-9]+/)) {
      if (w.length > 4 && !TAG_STOPWORDS.has(w) && tags.size < 6) tags.add(w);
    }
    return [...tags];
  }
  function isBmadPath(path) {
    if (path.includes("madchamber-runs") || path.endsWith("madchamber-memory.md")) return false;
    return path.startsWith("_bmad-output/") || path.startsWith("_bmad/") || /^docs\/(prd|architecture|epics|stories|sprint-status|.*brief.*|.*product-brief.*)/i.test(path);
  }

  // src/panel.ts
  var VERSION = "1.2.10";
  var REPO_URL = "https://github.com/pennytir/MadChamber";
  var BMC_URL = "https://buymeacoffee.com/pennydoescode";
  var STAR = `<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8z"/></svg>`;
  var GLYPH = {
    refresh: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.34-5.66M20 3v4h-4"/></svg>`,
    expand: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>`,
    minus: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14"/></svg>`,
    x: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>`,
    gear: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1 1.55V21a2 2 0 1 1-4 0v-.09a1.7 1.7 0 0 0-1.11-1.55 1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-1.55-1H3a2 2 0 1 1 0-4h.09a1.7 1.7 0 0 0 1.55-1.11 1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.7 1.7 0 0 0 1.87.34 1.7 1.7 0 0 0 1-1.55V3a2 2 0 1 1 4 0v.09c.62.29 1.04.9 1.11 1.55a1.7 1.7 0 0 0 1.87.34 1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.7 1.7 0 0 0-.34 1.87 1.7 1.7 0 0 0 1.55 1.11H21a2 2 0 1 1 0 4h-.09c-.65.07-1.26.49-1.51 1z"/></svg>`
  };
  var CUP = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M17 10h1.5a2.5 2.5 0 0 1 0 5H17"/><path d="M8 5.5c0-1 .8-1 .8-2M12 5.5c0-1 .8-1 .8-2"/></svg>`;
  var MONKEY = AVATARS.bmad;
  var WORKFLOW_AGENT = {
    annoyed: "bmad-agent-dev",
    "fast-lane": "bmad-agent-dev",
    "build-auto": "bmad-agent-dev",
    analyze: "bmad-agent-analyst",
    plan: "bmad-agent-pm",
    design: "bmad-agent-architect",
    stories: "bmad-agent-po",
    review: "bmad-agent-dev",
    retro: "bmad-agent-dev",
    setup: "bmad"
  };
  var root = document.querySelector("#root");
  if (!root) throw new Error("Panel root is missing");
  var rootEl = root;
  root.innerHTML = `
<header class="head">
  <span class="brand-monkey">${MONKEY}</span>
  <div class="head-title"><h1>Penny's Mad Chamber</h1><p id="setup" class="muted">Loading\u2026</p></div>
  <div class="head-actions">
    <button id="stars" type="button" class="stars-btn" title="GitHub stars \u2014 open repo">${STAR}<span id="stars-count">\u2014</span></button>
    <button id="refresh" type="button" class="icon-btn" title="Refresh">${GLYPH.refresh}</button>
    <button id="popout" type="button" class="icon-btn" title="Pop out mini window">${GLYPH.expand}</button>
    <button id="minimize" type="button" class="icon-btn" title="Minimize to ape circle">${GLYPH.minus}</button>
    <button id="open-settings" type="button" class="icon-btn" title="Prompt settings">${GLYPH.gear}</button>
  </div>
</header>
<section id="keypoints" class="keypoints main-view" hidden>
  <h2>Key points <span id="keypoints-kind" class="muted small"></span></h2>
  <ul id="keypoints-list"></ul>
</section>
<section class="fastlane main-view">
  <label for="goal">What do you want to change?</label>
  <div class="row"><input id="goal" placeholder="e.g. Add password reset flow" />
  <button id="fast" type="button" class="primary">Fast Lane build</button></div>
  <div id="workflows" class="row wrap"></div>
  <div class="row wrap lane-chips">
    <button type="button" data-lane="annoyed">Just build it</button>
    <button type="button" data-lane="plan">Plan first</button>
    <button type="button" data-lane="review">Review after</button>
  </div>
  <ul id="lane-thread" class="lane-thread"></ul>
</section>
<section id="settings-page" class="page-view" hidden>
  <nav class="crumb"><button type="button" class="linklike crumb-back" data-back>\u2039 Penny's Mad Chamber</button><span class="muted">/</span><span>Prompt settings</span></nav>
  <div class="prefs">
    <label><input type="checkbox" id="pref-goal" checked /> Include goal text</label>
    <label><input type="checkbox" id="pref-status" /> Include board status</label>
    <label><input type="checkbox" id="pref-path" /> Include file path (detail actions)</label>
    <input id="pref-custom" type="text" placeholder="Always add to prompts\u2026 e.g. Conventional Commits, pnpm only" />
  </div>
</section>
<section id="agents-page" class="page-view" hidden>
  <nav class="crumb"><button type="button" class="linklike crumb-back" data-back>\u2039 Penny's Mad Chamber</button><span class="muted">/</span><span>Agents</span></nav>
  <div class="row wrap">
    <button id="conjure-btn" type="button" class="primary">Conjure agent\u2026</button>
    <span class="muted small">10-question interview in chat, then avatar + agent installed for you.</span>
  </div>
  <div id="persona-list" class="persona-list"></div>
  <form id="persona-add" class="persona-add">
    <h3>Add agent manually</h3>
    <div class="row wrap">
      <input id="add-name" placeholder="Name e.g. Nova" required />
      <select id="add-pronouns"></select>
      <select id="add-age"></select>
      <select id="add-emotion"></select>
      <select id="add-skill"></select>
      <button type="submit" class="primary">Add agent</button>
    </div>
  </form>
</section>
<section id="memory" class="memory main-view" hidden>
  <h2>Project memory</h2>
  <ul id="memory-list"></ul>
</section>
<section class="agents-block main-view" aria-label="BMAD agents">
  <h2>BMAD agents <button type="button" class="linklike" id="open-agents">Customize\u2026</button></h2>
  <div id="agent-row" class="agent-row"></div>
</section>
<label class="search main-view">Search artifacts <input id="q" type="search" placeholder="brief, prd, story\u2026" /></label>
<section id="example-banner" class="example-banner main-view" hidden>
  <p><strong>Example project</strong> \u2014 packaged dummy BMAD data so you can see the board. Not your files.</p>
  <div class="row wrap">
    <button id="example-try" type="button" class="primary">Try example prompt</button>
    <button id="example-clear" type="button">Clear Example</button>
  </div>
</section>
<main id="board" class="main-view"></main>
<section id="detail" class="main-view" hidden></section>
<footer class="foot main-view">
  <span class="foot-monkey">${MONKEY}</span>
  <span>MadChamber v${VERSION}</span>
  <button id="bmc" type="button" class="bmc-btn">${CUP}<span>Buy me a coffee</span></button>
  <button id="repo" type="button" class="linklike">github.com/pennytir/MadChamber</button>
</footer>
<button id="mini-btn" type="button" class="mini-circle" title="Restore MadChamber mini window" hidden>
  <span class="mini-bulb" aria-hidden="true">\u{1F4A1}</span>
  <span class="mini-zzz" aria-hidden="true"><i>z</i><i>z</i><i>z</i></span>
  ${MONKEY}
</button>
<div id="miniwin" class="miniwin glass" hidden>
  <div class="miniwin-head" id="miniwin-head">
    <span class="miniwin-ape">${MONKEY}</span><strong>Penny's Mad Chamber</strong><span id="miniwin-status" class="muted small"></span>
    <span class="miniwin-spacer"></span>
    <button type="button" class="expand-pill" id="miniwin-expand" title="Expand back to full panel">\u2039\u203A</button>
    <button type="button" class="icon-btn miniwin-min" title="Minimize to ape circle">${GLYPH.minus}</button>
    <button type="button" class="icon-btn miniwin-close" title="Close">${GLYPH.x}</button>
  </div>
  <div class="miniwin-body">
    <p id="miniwin-line" class="muted small">Board summary loads in panel.</p>
    <div id="mini-agents" class="mini-agents"></div>
    <div class="row"><input id="mini-goal" placeholder="What do you want to change?" /><button type="button" id="mini-send" class="primary">Send</button></div>
    <div class="row wrap">
      <button type="button" data-mini="annoyed">Just build it</button>
      <button type="button" data-mini="plan">Plan first</button>
      <button type="button" data-mini="review">Review</button>
    </div>
  </div>
</div>`;
  var $2 = (sel) => root.querySelector(sel);
  var boardEl = $2("#board");
  var detailEl = $2("#detail");
  var setupEl = $2("#setup");
  var goalEl = $2("#goal");
  var cards = [];
  var contents = /* @__PURE__ */ new Map();
  var query = "";
  var exampleActive = false;
  var tagFilter = "";
  var manualTags = /* @__PURE__ */ new Map();
  var undoStack = [];
  var prefs = { goal: true, status: false, path: true, custom: "" };
  var personas = PERSONA_DEFS.map((x2) => ({ ...x2 }));
  var POOL_SIZES = {};
  for (let gi = 0; gi < PRONOUN_GROUPS.length; gi++) for (let ai = 0; ai < AGE_GROUPS.length; ai++) POOL_SIZES[`${PRONOUN_GROUPS[gi].replace("/", "-")}/${AGE_GROUPS[ai]}`] = gi * 6 + ai < 30 ? 21 : 20;
  async function saveAgents() {
    if (exampleActive) {
      void host.toast({ kind: "info", message: "Example only \u2014 agent changes are not saved." });
      return;
    }
    try {
      await host.writeFile("_bmad-output/madchamber-agents.json", JSON.stringify({ agents: personas }, null, 2));
    } catch {
      void host.toast({ kind: "error", message: "Could not save agents file." });
    }
  }
  function avatarHtml(persona) {
    if (persona.avatar) {
      const initial = (persona.name[0] ?? "?").toUpperCase();
      return `<span class="avatar"><span class="avatar-initial">${initial}</span><img class="avatar-img" src="../${persona.avatar}" alt="" onerror="this.remove()" /></span>`;
    }
    return `<span class="avatar">${AVATARS[persona.skill] ?? MONKEY}</span>`;
  }
  var escapeHtml = (t) => t.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  var md = new ue({
    gfm: true,
    renderer: {
      html: ({ text: text2 }) => escapeHtml(text2),
      link({ href, tokens }) {
        const label = this.parser.parseInline(tokens);
        return /^https?:\/\//i.test(href) ? `<a href="${escapeHtml(href)}">${label}</a>` : label;
      }
    }
  });
  function renderMarkdown(source) {
    return purify_default.sanitize(md.parse(source, { async: false }));
  }
  function el2(tag, cls, text2) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text2 !== void 0) n.textContent = text2;
    return n;
  }
  var lastAgentSkill = null;
  var lastHasOutput = false;
  async function draft(prompt, agentSkill, filePath) {
    if (agentSkill) {
      lastAgentSkill = agentSkill;
      renderAgents();
    }
    const goal = goalEl.value.trim();
    let text2 = prompt;
    if (prefs.goal && goal) text2 += goal;
    if (filePath && prefs.path) text2 += `
File: ${filePath}`;
    if (prefs.status && cards.length) {
      const live = cards.filter((c) => c.status === "in-progress" || c.status === "review").length;
      text2 += `
Board: ${cards.length} artifacts, ${live} in flight.`;
    }
    if (prefs.custom.trim()) text2 += `
${prefs.custom.trim()}`;
    try {
      await host.compose({ text: text2, mode: "append" });
      await host.toast({ kind: "success", message: "Draft placed in the current chat. Send it to run." });
      return true;
    } catch {
      await host.toast({ kind: "error", message: "No chat is open. Open a session, then try again." });
      return false;
    }
  }
  function laneBubble(who, text2) {
    const li = el2("li", `bubble ${who}`, text2);
    $2("#lane-thread").append(li);
    li.scrollIntoView({ block: "nearest" });
  }
  async function laneDraft(prompt, agentSkill, label) {
    const goal = goalEl.value.trim();
    laneBubble("user", goal || label);
    const ok = await draft(prompt, agentSkill);
    laneBubble("assistant", ok ? `Drafted to your chat \u2014 send it there. Tweaks? Buttons above re-draft instantly.` : `Could not draft \u2014 open a chat session first, then retry.`);
  }
  function activeAgents() {
    const active2 = /* @__PURE__ */ new Set();
    active2.add("bmad");
    for (const c of cards) {
      if (c.kind === "brief") active2.add("bmad-agent-analyst");
      if (c.kind === "prd") active2.add("bmad-agent-pm");
      if (c.kind === "ux") active2.add("bmad-agent-ux-designer");
      if (c.kind === "architecture") active2.add("bmad-agent-architect");
      if (c.kind === "epics" || c.kind === "sprint") active2.add("bmad-agent-po");
      if (c.status === "in-progress" || c.status === "review") active2.add("bmad-agent-dev");
    }
    if (lastAgentSkill) active2.add(lastAgentSkill);
    return active2;
  }
  function draftForPersona(persona) {
    if (!persona.enabled) {
      void host.toast({ kind: "info", message: `${persona.name} is off \u2014 drafting with Penny (chief) instead.` });
      const wf2 = WORKFLOWS.find((w) => w.id === "fast-lane");
      void draft(wf2.prompt, "bmad");
      return;
    }
    const wfId = Object.entries(WORKFLOW_AGENT).find(([, sk]) => sk === persona.skill)?.[0];
    const wf = WORKFLOWS.find((w) => w.id === wfId);
    void draft(wf?.prompt ?? `Use the ${persona.skill} skill as ${persona.name} (${persona.role}).

`, persona.skill);
  }
  var lastActiveAt = Date.now();
  function renderAgents() {
    const row = $2("#agent-row");
    row.replaceChildren();
    const active2 = activeAgents();
    for (const persona of personas) {
      const chip = document.createElement("button");
      chip.type = "button";
      const isActive = persona.enabled && active2.has(persona.skill);
      chip.className = `agent-chip${isActive ? " active" : ""}${persona.enabled ? "" : " disabled"}`;
      chip.title = persona.enabled ? `${persona.name} \u2014 ${persona.role} (${persona.skill}) \xB7 ${persona.pronouns} \xB7 click to draft its workflow` : `${persona.name} is off \u2014 click to draft with the bmad chief instead`;
      chip.innerHTML = avatarHtml(persona);
      chip.append(el2("span", "agent-name", persona.name));
      chip.addEventListener("click", () => draftForPersona(persona));
      row.append(chip);
    }
    const anyActive = [...active2].some((sk) => personas.some((x2) => x2.skill === sk && x2.enabled));
    const circle = $2("#mini-btn");
    circle.classList.toggle("glow", anyActive);
    circle.classList.toggle("thinking", anyActive);
    if (anyActive) {
      lastActiveAt = Date.now();
      circle.classList.remove("sleeping");
    }
    const miniRow = $2("#mini-agents");
    miniRow.replaceChildren();
    for (const persona of personas) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = `mini-agent${persona.enabled && active2.has(persona.skill) ? " active" : ""}${persona.enabled ? "" : " disabled"}`;
      b.title = `${persona.name} \u2014 ${persona.role}`;
      b.innerHTML = avatarHtml(persona);
      b.addEventListener("click", () => draftForPersona(persona));
      miniRow.append(b);
    }
  }
  function fingerprint(list) {
    let h2 = 0;
    const s = list.map((c) => `${c.path}:${c.status}:${c.tasksDone}/${c.tasksTotal}`).join("|");
    for (let i = 0; i < s.length; i++) h2 = h2 * 31 + s.charCodeAt(i) >>> 0;
    return h2.toString(16);
  }
  function fallbackPoints() {
    if (!cards.length) {
      return [
        "No BMAD output in this project yet \u2014 the board is empty.",
        "Install the official BMAD packages, run bmad setup, and artifacts land here automatically.",
        "Fastest path: the Set up BMAD\u2026 button above drafts the whole chain into chat."
      ].join("\n");
    }
    const live = cards.filter((c) => c.status === "in-progress" || c.status === "review");
    const done = cards.filter((c) => c.stage === "done").length;
    const lines = [
      `${cards.length} BMAD artifacts on the board, ${done} done.`,
      live.length ? `${live.length} in flight: ${live.map((c) => c.title).slice(0, 3).join(", ")}.` : "Nothing in flight \u2014 next ready story or Fast Lane build is the move.",
      lastHasOutput ? "BMAD setup detected in this project." : "No BMAD output yet \u2014 run BMAD setup to start."
    ];
    return lines.join("\n");
  }
  async function loadKeyPoints() {
    const section = $2("#keypoints");
    const listEl = $2("#keypoints-list");
    const kindEl = $2("#keypoints-kind");
    const key = `keypoints:v2:${fingerprint(cards)}`;
    let text2 = "";
    let ai = false;
    try {
      const stored = await host.storage.get(key);
      if (typeof stored === "string" && stored.trim()) text2 = stored;
    } catch {
    }
    if (!text2 && (exampleActive || cards.length === 0)) text2 = fallbackPoints();
    if (!text2) {
      const summary = cards.map((c) => {
        const first = (contents.get(c.path) ?? "").split("\n").map((l3) => l3.trim()).find(Boolean) ?? "";
        return `${c.stage}/${c.kind} ${c.title} (${c.status}, tasks ${c.tasksDone}/${c.tasksTotal}) \u2014 ${first.slice(0, 120)}`;
      }).join("\n").slice(0, 3e3);
      try {
        const r = await host.generate({
          prompt: `BMAD board state:
${summary}

Write exactly 3 short key-point lines about where this project stands and what happens next. Plain text lines only, no headings.`,
          system: "You summarize BMAD Method project board state in 3 short factual lines.",
          maxOutputTokens: 180
        });
        text2 = r.text.trim();
        ai = true;
        if (/was provided|cannot be determined|no board state/i.test(text2)) {
          text2 = fallbackPoints();
          ai = false;
        }
      } catch {
        text2 = fallbackPoints();
      }
      void host.storage.set(key, text2).catch(() => {
      });
    }
    const points = text2.split("\n").map((l3) => l3.replace(/^[-•\s]+/, "").trim()).filter(Boolean).slice(0, 5);
    listEl.replaceChildren(
      ...points.map((l3, i) => el2("li", i === 0 ? "kp-headline" : "", l3))
    );
    kindEl.textContent = ai ? "\xB7 AI" : "";
    section.hidden = false;
  }
  async function walk(host2) {
    const files = [];
    const queue = SCAN_ROOTS.map((p) => ({ path: p, depth: 0 }));
    const seen = new Set(SCAN_ROOTS);
    while (queue.length && files.length < 250) {
      const { path, depth } = queue.shift();
      let entries2;
      try {
        entries2 = (await host2.listDir(path)).entries;
      } catch {
        continue;
      }
      for (const e of entries2) {
        const p = `${path}/${e.name}`;
        if (e.kind === "directory") {
          if (depth < 3 && !seen.has(p)) {
            seen.add(p);
            queue.push({ path: p, depth: depth + 1 });
          }
        } else if (e.kind === "file" && /\.(md|ya?ml)$/i.test(e.name) && isBmadPath(p)) {
          try {
            const { content } = await host2.readFile(p);
            files.push({ path: p, content });
          } catch {
          }
        }
      }
    }
    return files;
  }
  function allTags(card) {
    return [.../* @__PURE__ */ new Set([...deriveTags(card), ...manualTags.get(card.path) ?? []])];
  }
  function snippetFor(card) {
    if (!query) return "";
    const content = contents.get(card.path) ?? "";
    const line = content.split("\n").find((l3) => l3.toLowerCase().includes(query));
    return line ? line.trim().slice(0, 140) : "";
  }
  function renderBoard() {
    boardEl.replaceChildren();
    detailEl.hidden = true;
    boardEl.hidden = false;
    for (const stage of STAGES) {
      const list = cards.filter((c) => {
        if (c.stage !== stage.id) return false;
        if (tagFilter && !allTags(c).includes(tagFilter)) return false;
        if (!query) return true;
        return c.title.toLowerCase().includes(query) || (contents.get(c.path) ?? "").toLowerCase().includes(query);
      });
      const sec = el2("section", "stage");
      const h2 = el2("h2", "", `${stage.label} `);
      h2.append(el2("span", "muted small", `\xB7 ${stage.hint} (${list.length})`));
      sec.append(h2);
      if (tagFilter && stage.id === STAGES[0].id) {
        const clear = el2("button", "tag-chip active", `filter: ${tagFilter} \xD7`);
        clear.type = "button";
        clear.addEventListener("click", () => {
          tagFilter = "";
          renderBoard();
        });
        sec.append(clear);
      }
      if (!list.length) {
        sec.append(el2("p", "empty", "Nothing here yet."));
      }
      for (const card of list) {
        const btn = el2("button", "card");
        btn.type = "button";
        btn.append(el2("span", "t", card.title));
        const meta = [`${card.kind}`, card.status !== "unknown" ? card.status : ""].filter(Boolean).join(" \xB7 ");
        btn.append(el2("span", "muted small", meta));
        if (card.tasksTotal > 0) {
          btn.append(el2("span", "muted small", `${card.tasksDone}/${card.tasksTotal} tasks`));
          const bar = el2("span", "progress");
          const fill = el2("span", "progress-fill");
          fill.style.width = `${Math.round(card.tasksDone / card.tasksTotal * 100)}%`;
          bar.append(fill);
          btn.append(bar);
        }
        const snip = snippetFor(card);
        if (snip) btn.append(el2("span", "muted small snippet", snip));
        const tagRow = el2("span", "tag-row");
        for (const t of allTags(card).slice(0, 5)) {
          const chip = el2("span", `tag-chip${manualTags.get(card.path)?.includes(t) ? " manual" : ""}`, t);
          chip.title = "Click card actions in detail to manage tags; click chip to filter";
          chip.addEventListener("click", (ev) => {
            ev.stopPropagation();
            tagFilter = t;
            renderBoard();
          });
          tagRow.append(chip);
        }
        if (tagRow.children.length) btn.append(tagRow);
        btn.append(el2("span", "muted small path", card.path));
        btn.addEventListener("click", () => void openCard(card));
        sec.append(btn);
      }
      boardEl.append(sec);
    }
  }
  async function persistContent(card, next, prev) {
    undoStack.push({ path: card.path, prev });
    contents.set(card.path, next);
    const lines = next.split("\n");
    let done = 0, total = 0;
    for (const l3 of lines) {
      const m = /^\s*-\s+\[( |x|X)\]\s+/.exec(l3);
      if (m) {
        total++;
        if (m[1].toLowerCase() === "x") done++;
      }
    }
    card.tasksDone = done;
    card.tasksTotal = total;
    if (exampleActive) {
      void host.toast({ kind: "info", message: "Example only \u2014 change kept in panel memory, not written to disk." });
      return true;
    }
    try {
      await host.writeFile(card.path, next);
      return true;
    } catch {
      undoStack.pop();
      void host.toast({ kind: "error", message: "Write failed \u2014 file unchanged." });
      return false;
    }
  }
  async function openCard(card) {
    boardEl.hidden = true;
    detailEl.hidden = false;
    detailEl.replaceChildren();
    const back = el2("button", "", "\u2190 Board");
    back.type = "button";
    back.addEventListener("click", renderBoard);
    detailEl.append(back, el2("h2", "", card.title));
    detailEl.append(
      el2("p", "muted small", `${card.stage} \xB7 ${card.kind} \xB7 ${card.status} \xB7 ${card.path}`)
    );
    const actions = el2("div", "row wrap");
    for (const w of WORKFLOWS.filter((w2) => ["fast-lane", "review", "retro"].includes(w2.id))) {
      const b = el2("button", w.id === "fast-lane" ? "primary" : "", w.label);
      b.type = "button";
      b.addEventListener("click", () => void draft(`${w.prompt}${card.path}`, WORKFLOW_AGENT[w.id], card.path));
      actions.append(b);
    }
    const editBtn = el2("button", "", "Edit");
    editBtn.type = "button";
    const revertBtn = el2("button", "", "Revert");
    revertBtn.type = "button";
    revertBtn.disabled = !undoStack.some((u) => u.path === card.path);
    revertBtn.title = "Undo last task/edit change in this panel session";
    revertBtn.addEventListener("click", async () => {
      const entry = [...undoStack].reverse().find((u) => u.path === card.path);
      if (!entry) return;
      undoStack.splice(undoStack.indexOf(entry), 1);
      contents.set(card.path, entry.prev);
      if (!exampleActive) {
        try {
          await host.writeFile(card.path, entry.prev);
        } catch {
        }
      }
      void host.toast({ kind: "success", message: "Reverted last change." });
      void openCard(card);
    });
    actions.append(editBtn, revertBtn);
    detailEl.append(actions);
    const doc = el2("div", "doc");
    const taskBox = el2("div", "task-box");
    const editor = document.createElement("textarea");
    editor.className = "editor";
    editor.hidden = true;
    const saveRow = el2("div", "row wrap");
    const saveBtn = el2("button", "primary", "Save");
    saveBtn.type = "button";
    const cancelBtn = el2("button", "", "Cancel");
    cancelBtn.type = "button";
    saveRow.append(saveBtn, cancelBtn);
    saveRow.hidden = true;
    detailEl.append(taskBox, editor, saveRow, doc);
    const show = (text2) => {
      doc.innerHTML = /\.md$/i.test(card.path) ? renderMarkdown(text2) : "";
      if (!/\.md$/i.test(card.path)) doc.textContent = text2;
      renderTasks(text2);
    };
    const renderTasks = (text2) => {
      taskBox.replaceChildren();
      const lines = text2.split("\n");
      const tasks = lines.map((l3, i) => ({ l: l3, i })).filter(({ l: l3 }) => /^\s*-\s+\[( |x|X)\]\s+/.test(l3));
      if (!tasks.length) {
        taskBox.hidden = true;
        return;
      }
      taskBox.hidden = false;
      taskBox.append(el2("h3", "", "Tasks"));
      for (const { l: l3, i } of tasks) {
        const m = /^\s*-\s+\[( |x|X)\]\s+(.*)$/.exec(l3);
        const done = m[1].toLowerCase() === "x";
        const row = el2("div", "task-row");
        const toggle = el2("button", done ? "task-check done" : "task-check", done ? "\u2713" : "\u25CB");
        toggle.type = "button";
        toggle.title = done ? "Reopen task" : "Complete task";
        toggle.addEventListener("click", async () => {
          const cur = contents.get(card.path) ?? text2;
          const curLines = cur.split("\n");
          curLines[i] = curLines[i].replace(/\[( |x|X)\]/, done ? "[ ]" : "[x]");
          const next = curLines.join("\n");
          if (await persistContent(card, next, cur)) void openCard(card);
        });
        const ask = el2("button", "", "Ask AI");
        ask.type = "button";
        ask.title = "Draft a prompt for the agent to do this task";
        ask.addEventListener("click", () => void draft(`Use bmad-build for this task in ${card.path}:
- [${done ? "x" : " "}] ${m[2]}
`, "bmad-agent-dev", card.path));
        row.append(toggle, el2("span", done ? "task-text done" : "task-text", m[2]), ask);
        taskBox.append(row);
      }
    };
    editBtn.addEventListener("click", () => {
      editor.value = contents.get(card.path) ?? "";
      editor.hidden = false;
      saveRow.hidden = false;
      doc.hidden = true;
      taskBox.hidden = true;
      editor.focus();
    });
    cancelBtn.addEventListener("click", () => {
      editor.hidden = true;
      saveRow.hidden = true;
      doc.hidden = false;
      taskBox.hidden = false;
    });
    saveBtn.addEventListener("click", async () => {
      const cur = contents.get(card.path) ?? "";
      if (editor.value !== cur && await persistContent(card, editor.value, cur)) void openCard(card);
    });
    const tagBox = el2("div", "tag-editor");
    const renderTags = () => {
      tagBox.replaceChildren(el2("h3", "", "Tags"));
      const row = el2("div", "row wrap");
      for (const t of allTags(card)) {
        const chip = el2("span", "tag-chip manual", `${t} \xD7`);
        chip.title = "Remove manual tag (auto tags are derived)";
        chip.addEventListener("click", async () => {
          const cur = manualTags.get(card.path) ?? [];
          manualTags.set(card.path, cur.filter((x2) => x2 !== t));
          await saveTags();
          renderTags();
        });
        row.append(chip);
      }
      const input = document.createElement("input");
      input.placeholder = "add tag\u2026";
      input.className = "tag-input";
      const add = el2("button", "", "Add tag");
      add.type = "button";
      const suggest = el2("button", "", "AI suggest tags");
      suggest.type = "button";
      const doAdd = async (raw) => {
        const t = raw.trim().toLowerCase().replace(/\s+/g, "-");
        if (!t) return;
        const cur = manualTags.get(card.path) ?? [];
        if (!cur.includes(t)) manualTags.set(card.path, [...cur, t]);
        await saveTags();
        renderTags();
      };
      add.addEventListener("click", () => void doAdd(input.value));
      input.addEventListener("keydown", (e) => {
        if (e.key === "Enter") void doAdd(input.value);
      });
      suggest.addEventListener("click", async () => {
        const content = (contents.get(card.path) ?? "").slice(0, 2500);
        let suggested = deriveTags(card);
        try {
          const r = await host.generate({ prompt: `BMAD artifact titled "${card.title}":
${content}
Suggest up to 4 short lowercase tags (kebab-case), comma-separated, nothing else.`, system: "You suggest short kebab-case tags.", maxOutputTokens: 60 });
          suggested = [.../* @__PURE__ */ new Set([...suggested, ...r.text.split(",").map((t) => t.trim().toLowerCase().replace(/\s+/g, "-")).filter(Boolean)])];
        } catch {
        }
        const cur = manualTags.get(card.path) ?? [];
        manualTags.set(card.path, [.../* @__PURE__ */ new Set([...cur, ...suggested])]);
        await saveTags();
        renderTags();
        void host.toast({ kind: "success", message: `Tags: ${suggested.join(", ")}` });
      });
      row.append(input, add, suggest);
      tagBox.append(row);
      return row;
    };
    detailEl.append(tagBox);
    renderTags();
    if (contents.has(card.path)) show(contents.get(card.path));
    else {
      doc.textContent = "Loading\u2026";
      try {
        const { content } = await host.readFile(card.path);
        contents.set(card.path, content);
        show(content);
      } catch {
        doc.textContent = "Could not read this file.";
      }
    }
  }
  async function saveTags() {
    if (exampleActive) return;
    const obj = {};
    for (const [k, v2] of manualTags) if (v2.length) obj[k] = v2;
    try {
      await host.writeFile("_bmad-output/madchamber-tags.json", JSON.stringify(obj, null, 2));
    } catch {
      void host.toast({ kind: "error", message: "Could not save tags file." });
    }
  }
  var popoverMode = false;
  var popoversSupported = false;
  function renderPopover(data) {
    rootEl.innerHTML = `
  <div class="pop-card">
    <div class="miniwin-head">
      <span class="miniwin-ape">${MONKEY}</span><strong>Penny's Mad Chamber</strong>
      <span class="miniwin-spacer"></span>
      <button type="button" class="icon-btn" id="pop-close" title="Close">${GLYPH.x}</button>
    </div>
    <div class="miniwin-body">
      <p class="muted small">${data.line ?? "Board summary unavailable."}</p>
      <div class="mini-agents"></div>
      <div class="row"><input id="pop-goal" placeholder="What do you want to change?" /><button type="button" id="pop-send" class="primary">Send</button></div>
      <div class="row wrap">
        <button type="button" data-pop="annoyed">Just build it</button>
        <button type="button" data-pop="plan">Plan first</button>
        <button type="button" data-pop="review">Review</button>
      </div>
    </div>
  </div>`;
    const row = rootEl.querySelector(".mini-agents");
    for (const persona of personas) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = `mini-agent${persona.enabled ? "" : " disabled"}`;
      b.title = `${persona.name} \u2014 ${persona.role}`;
      b.innerHTML = avatarHtml(persona);
      b.addEventListener("click", () => draftForPersona(persona));
      row.append(b);
    }
    const send = (workflowId) => {
      const goal = rootEl.querySelector("#pop-goal")?.value.trim() ?? "";
      let prompt = WORKFLOWS.find((w) => w.id === workflowId)?.prompt ?? "";
      let skill = WORKFLOW_AGENT[workflowId] ?? "bmad-agent-dev";
      if (workflowId === "plan") {
        prompt = "Use madchamber-analyze then madchamber-plan for this. Stop after PRD for my review:\n\n";
        skill = "bmad-agent-pm";
      }
      if (workflowId === "review") prompt = "Use madchamber-review (bmad-code-review) on the latest change against its story criteria:\n\n";
      const prevGoal = goalEl.value;
      goalEl.value = goal;
      void draft(prompt + goal, skill).then(() => {
        goalEl.value = prevGoal;
      });
    };
    rootEl.querySelector("#pop-send").addEventListener("click", () => send("fast-lane"));
    rootEl.querySelector("#pop-goal").addEventListener("keydown", (e) => {
      if (e.key === "Enter") send("fast-lane");
    });
    for (const b of [...rootEl.querySelectorAll("[data-pop]")]) b.addEventListener("click", () => send(b.dataset.pop));
    rootEl.querySelector("#pop-close").addEventListener("click", () => void host.close().catch(() => {
    }));
  }
  async function load() {
    if (popoverMode) return;
    setupEl.textContent = "Scanning BMAD artifacts\u2026";
    const files = await walk(host);
    let hasBmad = false;
    try {
      await host.listDir("_bmad");
      hasBmad = true;
    } catch {
    }
    personas = PERSONA_DEFS.map((x2) => ({ ...x2 }));
    try {
      const rawAgents = JSON.parse((await host.readFile("_bmad-output/madchamber-agents.json")).content);
      if (Array.isArray(rawAgents.agents)) {
        for (const entry of rawAgents.agents) {
          if (!entry || typeof entry.id !== "string") continue;
          const idx = personas.findIndex((x2) => x2.id === entry.id);
          if (idx >= 0) personas[idx] = { ...personas[idx], ...entry };
          else personas.push({ ...entry, enabled: entry.enabled !== false, custom: true });
        }
      }
    } catch {
    }
    manualTags = /* @__PURE__ */ new Map();
    try {
      const raw = JSON.parse((await host.readFile("_bmad-output/madchamber-tags.json")).content);
      for (const [k, v2] of Object.entries(raw)) if (Array.isArray(v2)) manualTags.set(k, v2.filter((x2) => typeof x2 === "string"));
    } catch {
    }
    try {
      const mem = (await host.readFile("_bmad-output/madchamber-memory.md")).content;
      const lines = mem.split("\n").map((l3) => l3.trim()).filter(Boolean).slice(-8);
      const list = $2("#memory-list");
      list.replaceChildren(...lines.map((l3) => el2("li", "", l3.replace(/^[-#*\s]+/, ""))));
      $2("#memory").hidden = lines.length === 0;
    } catch {
      $2("#memory").hidden = true;
    }
    const board = buildBoard(files);
    board.setup.hasBmad ||= hasBmad;
    cards = board.cards;
    contents = new Map(files.map((f) => [f.path, f.content]));
    const live = cards.filter((c) => c.status === "in-progress" || c.status === "review").length;
    void host.setBadge(live > 0 ? live : null).catch(() => {
    });
    setupEl.textContent = board.setup.hasOutput ? `${cards.length} artifacts \xB7 ${hasBmad ? "_bmad/ present" : "no _bmad/ found \u2014 run BMAD setup below"}` : "No BMAD output yet. Install: npx bmad-method install \u2014 then use \u201CBMAD setup\u201D.";
    lastHasOutput = board.setup.hasOutput;
    if (!board.setup.hasOutput && cards.length === 0) {
      let dismissed = false;
      try {
        dismissed = await host.storage.get("example:dismissed") === true;
      } catch {
      }
      if (!dismissed) {
        exampleActive = true;
        cards = buildBoard(EXAMPLE_FILES).cards;
        contents = new Map(EXAMPLE_FILES.map((f) => [f.path, f.content]));
        lastHasOutput = true;
        setupEl.textContent = "Example project \u2014 packaged dummy data. Clear it below for your real (empty) board.";
        $2("#example-banner").hidden = false;
        renderAgents();
        renderBoard();
        void loadKeyPoints();
        return;
      }
    }
    exampleActive = false;
    $2("#example-banner").hidden = true;
    renderAgents();
    if (!board.setup.hasOutput && cards.length === 0) {
      const emptyBox = el2("div", "empty-box");
      emptyBox.append(el2("p", "empty", "No _bmad-output/ or BMAD docs in this project. Use \u201CSet up BMAD\u2026\u201D above to draft the setup prompt in chat."));
      const showExample = el2("button", "", "Show example");
      showExample.type = "button";
      showExample.addEventListener("click", async () => {
        try {
          await host.storage.set("example:dismissed", false);
        } catch {
        }
        void load();
      });
      emptyBox.append(showExample);
      boardEl.replaceChildren(emptyBox);
      void loadKeyPoints();
      return;
    }
    renderBoard();
    void loadKeyPoints();
  }
  var host = connectHost();
  var offReady = host.onReady((ready) => {
    applyHostReady(ready, document.documentElement);
    document.documentElement.dataset.formfactor = ready.device?.formFactor ?? "desktop";
    popoversSupported = ready.features?.popovers === true;
    if (ready.surface === "popover" && !popoverMode) {
      popoverMode = true;
      document.documentElement.classList.add("oc-themed");
      renderPopover({ line: ready.popover?.data && typeof ready.popover.data === "object" && "line" in ready.popover.data ? String(ready.popover.data.line ?? "") : void 0 });
      rootEl.style.visibility = "visible";
      return;
    }
    document.documentElement.classList.add("oc-themed");
    root.style.visibility = "visible";
  });
  void host.onDirectory(() => void load());
  $2("#refresh").addEventListener("click", () => void load());
  $2("#q").addEventListener("input", (e) => {
    query = e.target.value.toLowerCase();
    renderBoard();
  });
  var fastLane = WORKFLOWS.find((w) => w.id === "fast-lane");
  $2("#fast").addEventListener("click", () => void laneDraft(fastLane.prompt, WORKFLOW_AGENT[fastLane.id], "Fast Lane build"));
  goalEl.addEventListener("keydown", (e) => {
    if (e.key === "Enter") void laneDraft(fastLane.prompt, WORKFLOW_AGENT[fastLane.id], "Fast Lane build");
  });
  for (const chip of [...root.querySelectorAll("[data-lane]")]) {
    chip.addEventListener("click", () => {
      const lane = chip.dataset.lane;
      if (lane === "annoyed") {
        const wf = WORKFLOWS.find((w) => w.id === "annoyed");
        void laneDraft(wf.prompt, WORKFLOW_AGENT[wf.id], "Just build it");
      } else if (lane === "plan") void laneDraft("Use madchamber-analyze then madchamber-plan for this. Stop after PRD for my review:\n\n", "bmad-agent-pm", "Plan first");
      else void laneDraft("Use madchamber-review (bmad-code-review) on the latest change against its story criteria:\n\n", "bmad-agent-dev", "Review after");
    });
  }
  void (async () => {
    try {
      const stored = await host.storage.get("prefs");
      if (stored && typeof stored === "object" && !Array.isArray(stored)) prefs = { ...prefs, ...stored };
    } catch {
    }
    const g = $2("#pref-goal"), st2 = $2("#pref-status"), pa = $2("#pref-path"), cu = $2("#pref-custom");
    g.checked = prefs.goal;
    st2.checked = prefs.status;
    pa.checked = prefs.path;
    cu.value = prefs.custom;
    const save = () => {
      prefs = { goal: g.checked, status: st2.checked, path: pa.checked, custom: cu.value };
      void host.storage.set("prefs", prefs).catch(() => {
      });
    };
    for (const n of [g, st2, pa]) n.addEventListener("change", save);
    cu.addEventListener("input", save);
  })();
  function showPage(page) {
    rootEl.dataset.page = page;
    $2("#settings-page").hidden = page !== "settings";
    $2("#agents-page").hidden = page !== "agents";
    if (!page) renderBoard();
    else {
      detailEl.hidden = true;
      boardEl.hidden = true;
    }
  }
  $2("#open-settings").addEventListener("click", () => showPage("settings"));
  $2("#open-agents").addEventListener("click", () => {
    renderPersonas();
    showPage("agents");
  });
  for (const b of [...root.querySelectorAll("[data-back]")]) b.addEventListener("click", () => showPage(""));
  $2("#conjure-btn").addEventListener("click", () => void draft("Use the conjure skill: interview me with the native question tool (10 questions), then insert my agent into _bmad-output/madchamber-agents.json, assign a pooled avatar, and call madchamber_install_agent.\n\n", "bmad"));
  var miniwin = $2("#miniwin");
  var miniCircle = $2("#mini-btn");
  function syncMiniLine() {
    const live = cards.filter((c) => c.status === "in-progress" || c.status === "review").length;
    $2("#miniwin-line").textContent = exampleActive ? "Example board \u2014 clear it in the main panel for your real board." : `${cards.length} artifacts \xB7 ${live} in flight`;
    $2("#miniwin-status").textContent = exampleActive ? "example" : "";
  }
  function fitCollapsed() {
    const shown = miniwin.hidden ? miniCircle : miniwin;
    const height = Math.ceil(shown.getBoundingClientRect().height) + 28;
    void host.setHeight(height).catch(() => {
    });
  }
  function openMini() {
    rootEl.classList.add("panel-collapsed");
    miniwin.hidden = false;
    miniCircle.hidden = true;
    syncMiniLine();
    fitCollapsed();
  }
  function toCircle() {
    rootEl.classList.add("panel-collapsed");
    miniwin.hidden = true;
    miniCircle.hidden = false;
    syncMiniLine();
    fitCollapsed();
  }
  function closeMini() {
    miniwin.hidden = true;
    miniCircle.hidden = true;
    rootEl.classList.remove("panel-collapsed");
    void host.setHeight(0).catch(() => {
    });
  }
  $2("#miniwin-expand").addEventListener("click", closeMini);
  setInterval(() => {
    if (!miniCircle.classList.contains("thinking") && Date.now() - lastActiveAt > 6e4) {
      miniCircle.classList.add("sleeping");
      setTimeout(() => miniCircle.classList.remove("sleeping"), 6500);
    }
  }, 5e3);
  var PENNY = readPetContribution({ face: "assets/penny.svg", title: "Penny", size: 72 });
  async function popOutPet() {
    if (!PENNY) return;
    const next = popOut({ open: false, panelOpen: true, pets: [PENNY] });
    await host.storage.set("chamberpets.modal", JSON.parse(JSON.stringify(next))).catch(() => {
    });
    await host.close().catch(() => {
    });
  }
  $2("#popout").addEventListener("click", () => {
    void popOutPet();
  });
  $2("#minimize").addEventListener("click", () => {
    void popOutPet();
  });
  miniCircle.addEventListener("click", openMini);
  $2(".miniwin-min").addEventListener("click", toCircle);
  $2(".miniwin-close").addEventListener("click", closeMini);
  var miniHead = $2("#miniwin-head");
  miniHead.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button")) return;
    const rect = miniwin.getBoundingClientRect();
    const dx = e.clientX - rect.left, dy = e.clientY - rect.top;
    miniHead.setPointerCapture(e.pointerId);
    const move = (ev) => {
      const x2 = Math.min(Math.max(8, ev.clientX - dx), window.innerWidth - 90);
      const y2 = Math.min(Math.max(8, ev.clientY - dy), window.innerHeight - 70);
      miniwin.style.left = `${x2}px`;
      miniwin.style.top = `${y2}px`;
      miniwin.style.right = "auto";
      miniwin.style.bottom = "auto";
    };
    const up = () => {
      miniHead.removeEventListener("pointermove", move);
      miniHead.removeEventListener("pointerup", up);
    };
    miniHead.addEventListener("pointermove", move);
    miniHead.addEventListener("pointerup", up);
  });
  function miniSendWorkflow(id) {
    const miniGoal = $2("#mini-goal").value.trim();
    goalEl.value = miniGoal;
    if (id === "annoyed") {
      const wf = WORKFLOWS.find((w) => w.id === "annoyed");
      void laneDraft(wf.prompt, WORKFLOW_AGENT[wf.id], "Just build it");
    } else if (id === "plan") void laneDraft("Use madchamber-analyze then madchamber-plan for this. Stop after PRD for my review:\n\n", "bmad-agent-pm", "Plan first");
    else if (id === "review") void laneDraft("Use madchamber-review (bmad-code-review) on the latest change against its story criteria:\n\n", "bmad-agent-dev", "Review");
    else void laneDraft(fastLane.prompt, WORKFLOW_AGENT[fastLane.id], "Fast Lane build");
  }
  $2("#mini-send").addEventListener("click", () => miniSendWorkflow("fast"));
  $2("#mini-goal").addEventListener("keydown", (e) => {
    if (e.key === "Enter") miniSendWorkflow("fast");
  });
  for (const b of [...root.querySelectorAll("[data-mini]")]) b.addEventListener("click", () => miniSendWorkflow(b.dataset.mini));
  for (const w of WORKFLOWS.filter((w2) => w2.id !== "fast-lane")) {
    const b = el2("button", "", w.label);
    b.type = "button";
    b.title = w.skill;
    b.addEventListener("click", () => void draft(w.prompt, WORKFLOW_AGENT[w.id]));
    $2("#workflows").append(b);
  }
  $2("#repo").addEventListener("click", () => void host.openUrl(REPO_URL).catch(() => {
  }));
  $2("#stars").addEventListener("click", () => void host.openUrl(REPO_URL).catch(() => {
  }));
  void (async () => {
    const countEl = $2("#stars-count");
    const fmt = (n) => n >= 1e3 ? `${(n / 1e3).toFixed(1).replace(".", ",").replace(/,0$/, "")}k` : String(n);
    let cached = null;
    try {
      const raw = await host.storage.get("stars");
      if (raw && typeof raw === "object" && !Array.isArray(raw)) cached = raw;
    } catch {
    }
    if (cached?.count !== void 0 && cached.at !== void 0 && Date.now() - cached.at < 36e5) {
      countEl.textContent = fmt(cached.count);
      return;
    }
    try {
      const res = await fetch("https://api.github.com/repos/pennytir/MadChamber", { headers: { Accept: "application/vnd.github+json" } });
      if (!res.ok) throw new Error(String(res.status));
      const data = await res.json();
      if (typeof data.stargazers_count === "number") {
        countEl.textContent = fmt(data.stargazers_count);
        void host.storage.set("stars", { count: data.stargazers_count, at: Date.now() }).catch(() => {
        });
      }
    } catch {
    }
  })();
  $2("#bmc").addEventListener("click", () => void host.openUrl(BMC_URL).catch(() => {
  }));
  $2("#example-try").addEventListener("click", () => {
    goalEl.value = "Add an example search page";
    const wf = WORKFLOWS.find((w) => w.id === "annoyed");
    void draft(wf.prompt, WORKFLOW_AGENT[wf.id]).then(() => {
      goalEl.value = "";
    });
  });
  $2("#example-clear").addEventListener("click", async () => {
    exampleActive = false;
    try {
      await host.storage.set("example:dismissed", true);
    } catch {
    }
    $2("#example-banner").hidden = true;
    $2("#keypoints").hidden = true;
    void load();
  });
  function selectOptions(values, current) {
    return values.map((v2) => `<option ${v2 === current ? "selected" : ""}>${v2}</option>`).join("");
  }
  function renderPersonas() {
    const list = $2("#persona-list");
    list.replaceChildren();
    for (const persona of personas) {
      const card = el2("div", `persona-card${persona.enabled ? "" : " disabled"}`);
      const top = el2("div", "row wrap");
      top.innerHTML = avatarHtml(persona);
      top.append(el2("strong", "", persona.name));
      const on2 = document.createElement("label");
      on2.className = "persona-on";
      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.checked = persona.enabled;
      on2.append(cb, el2("span", "", persona.enabled ? "On" : "Off"));
      cb.addEventListener("change", async () => {
        persona.enabled = cb.checked;
        await saveAgents();
        renderAgents();
        renderPersonas();
        void host.toast({ kind: "info", message: `${persona.name} ${persona.enabled ? "enabled" : "disabled \u2014 swarm steps for this agent will be skipped"}.` });
      });
      top.append(on2);
      const reroll = el2("button", "", "Reroll avatar");
      reroll.type = "button";
      reroll.addEventListener("click", async () => {
        const dir = persona.pronouns.replace("/", "-");
        const n = POOL_SIZES[`${dir}/${persona.ageGroup}`] ?? 7;
        persona.avatar = `assets/avatars/pool/${dir}/${persona.ageGroup}-${String(Math.floor(Math.random() * n) + 1).padStart(3, "0")}.svg`;
        await saveAgents();
        renderAgents();
        renderPersonas();
      });
      top.append(reroll);
      if (persona.custom) {
        const del = el2("button", "", "Remove");
        del.type = "button";
        del.addEventListener("click", async () => {
          personas = personas.filter((x2) => x2.id !== persona.id);
          await saveAgents();
          renderAgents();
          renderPersonas();
        });
        top.append(del);
      }
      const fields = el2("div", "row wrap persona-fields");
      const nameIn = document.createElement("input");
      nameIn.value = persona.name;
      nameIn.placeholder = "Name";
      const bioIn = document.createElement("input");
      bioIn.value = persona.bio;
      bioIn.placeholder = "Bio";
      const pronSel = document.createElement("select");
      pronSel.innerHTML = selectOptions(PRONOUN_GROUPS, persona.pronouns);
      const ageSel = document.createElement("select");
      ageSel.innerHTML = selectOptions(AGE_GROUPS, persona.ageGroup);
      const emoSel = document.createElement("select");
      emoSel.innerHTML = selectOptions(EMOTIONS, persona.emotion);
      const colorIn = document.createElement("input");
      colorIn.type = "color";
      colorIn.value = persona.color;
      colorIn.title = "Avatar color";
      const apply3 = async () => {
        persona.name = nameIn.value.trim() || persona.name;
        persona.bio = bioIn.value;
        persona.pronouns = pronSel.value;
        persona.ageGroup = ageSel.value;
        persona.emotion = emoSel.value;
        persona.color = colorIn.value;
        persona.avatar = poolAvatarFor(persona.id, persona.pronouns, persona.ageGroup, POOL_SIZES);
        await saveAgents();
        renderAgents();
      };
      for (const n of [nameIn, bioIn]) n.addEventListener("change", () => void apply3());
      for (const n of [pronSel, ageSel, emoSel]) n.addEventListener("change", () => void apply3());
      colorIn.addEventListener("change", () => void apply3());
      fields.append(nameIn, pronSel, ageSel, emoSel, colorIn, bioIn);
      card.append(top, fields);
      list.append(card);
    }
  }
  {
    const pron = $2("#add-pronouns");
    const age = $2("#add-age");
    const emo = $2("#add-emotion");
    const skills = [...new Set(WORKFLOWS.map((w) => w.skill))].sort();
    const skillSel = $2("#add-skill");
    skillSel.innerHTML = skills.map((x2) => `<option>${x2}</option>`).join("");
    pron.innerHTML = selectOptions(PRONOUN_GROUPS, "they/them");
    age.innerHTML = selectOptions(AGE_GROUPS, "adult");
    emo.innerHTML = selectOptions(EMOTIONS, "calm");
    $2("#persona-add").addEventListener("submit", async (e) => {
      e.preventDefault();
      const name = $2("#add-name").value.trim();
      if (!name) return;
      const id = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      if (!id || personas.some((x2) => x2.id === id)) {
        void host.toast({ kind: "error", message: "Name taken or invalid \u2014 pick another." });
        return;
      }
      const persona = {
        id,
        name,
        role: "Custom advisor",
        skill: skillSel.value,
        pronouns: pron.value,
        ageGroup: age.value,
        emotion: emo.value,
        bio: "",
        color: "#8B5CF6",
        enabled: true,
        avatar: poolAvatarFor(id, pron.value, age.value, POOL_SIZES),
        custom: true
      };
      personas.push(persona);
      await saveAgents();
      renderAgents();
      renderPersonas();
      $2("#add-name").value = "";
      void host.toast({ kind: "success", message: `${name} conjured into the roster (avatar assigned from pool).` });
    });
  }
  renderAgents();
  void load();
  window.addEventListener(
    "pagehide",
    () => {
      offReady();
      host.dispose();
    },
    { once: true }
  );
})();
/*! Bundled license information:

dompurify/dist/purify.es.mjs:
  (*! @license DOMPurify 3.5.1 | (c) Cure53 and other contributors | Released under the Apache license 2.0 and Mozilla Public License 2.0 | github.com/cure53/DOMPurify/blob/3.5.1/LICENSE *)
  (*! regenerator-runtime -- Copyright (c) 2014-present, Facebook, Inc. -- license (MIT): https://github.com/babel/babel/blob/main/packages/babel-helpers/LICENSE *)
*/
