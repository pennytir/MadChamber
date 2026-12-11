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
    openWalkthrough: ({ base }) => {
      const trimmed = base.trim();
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
    const text = request.text?.trim().slice(0, GUEST_ATTACH_TEXT_MAX);
    const author = request.author?.trim().slice(0, GUEST_ATTACH_AUTHOR_MAX);
    const kind = request.kind === "pull" ? "pull" : "issue";
    const next = {
      providerId: request.providerId.trim(),
      id,
      title: title || id,
      url,
      kind
    };
    if (text) {
      next.text = text;
    }
    if (author) {
      next.author = author;
    }
    if (kind === "pull") {
      const head = clampBranch(request.branches?.head);
      const base = clampBranch(request.branches?.base);
      if (head && base) {
        next.branches = { head, base };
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
    const readWorkspace = async (query) => {
      if (query.kind !== "projects")
        requireIdentity(query.projectId);
      const result = await send({ ...envelope, type: "workspace-read", id: nextId2(), payload: query });
      if (!result || !("kind" in result) || !("state" in result) || result.kind !== query.kind)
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
          const text = (error instanceof Error ? error.message : String(error)).trim();
          answer({ ok: false, error: (text || "Action failed.").slice(0, GUEST_RESOLVE_ERROR_MAX) });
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
        const fail = (text) => answer({ error: (text.trim() || "Could not read the edited file.").slice(0, GUEST_RESOLVE_ERROR_MAX) });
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
          const text = (error instanceof Error ? error.message : String(error)).trim();
          answer({ error: (text || "Command failed.").slice(0, GUEST_RESOLVE_ERROR_MAX) });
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
    const subscribeWorkspace = async (query, listener) => {
      if (query.kind !== "projects")
        requireIdentity(query.projectId);
      const subscriptionId = nextId(ids);
      workspaceListeners.set(subscriptionId, listener);
      try {
        await request({ ...envelope, type: "workspace-subscribe", id: nextId(ids), payload: { subscriptionId, query } });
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
      answerBlock: (text) => request({
        channel: OPENCHAMBER_SDK_CHANNEL,
        v: OPENCHAMBER_SDK_API_VERSION,
        type: "block-answer",
        id: nextId(ids),
        payload: { text: text.trim().slice(0, GUEST_BLOCK_ANSWER_MAX) }
      }),
      writeClipboard: (text) => request({
        channel: OPENCHAMBER_SDK_CHANNEL,
        v: OPENCHAMBER_SDK_API_VERSION,
        type: "clipboard-write",
        id: nextId(ids),
        payload: { text }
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
  var mix = (color, pct, base = "transparent") => `color-mix(in srgb, ${color} ${pct}%, ${base})`;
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
  var PERSONA_DEFS = [
    { id: "madchamber", name: "Penny", role: "Chief of Staff", skill: "bmad", pronouns: "it/its", ageGroup: "adult", emotion: "focused", color: "#8B5CF6", bio: "Chief of Staff. Routes work to the right specialist.", enabled: true },
    { id: "mary", name: "Mary", role: "Analyst", skill: "bmad-agent-analyst", pronouns: "she/her", ageGroup: "adult", emotion: "curious", color: "#2563EB", bio: "Analyst. Briefs, research, discovery.", enabled: true },
    { id: "john", name: "John", role: "PM", skill: "bmad-agent-pm", pronouns: "he/him", ageGroup: "adult", emotion: "stern", color: "#0F766E", bio: "Product manager. PRD and acceptance criteria.", enabled: true },
    { id: "sally", name: "Sally", role: "UX Designer", skill: "bmad-agent-ux-designer", pronouns: "she/her", ageGroup: "young-adult", emotion: "cheerful", color: "#DB2777", bio: "UX designer. Flows, screens, interaction.", enabled: true },
    { id: "winston", name: "Winston", role: "Architect", skill: "bmad-agent-architect", pronouns: "he/him", ageGroup: "senior", emotion: "calm", color: "#475569", bio: "Architect. Modules, seams, data, failure modes.", enabled: true },
    { id: "sofia", name: "Sofia", role: "PO", skill: "bmad-agent-po", pronouns: "she/her", ageGroup: "adult", emotion: "focused", color: "#D97706", bio: "Product owner. Epics, story slicing, sprint status.", enabled: true },
    { id: "amelia", name: "Amelia", role: "Dev", skill: "bmad-agent-dev", pronouns: "they/them", ageGroup: "young-adult", emotion: "determined", color: "#16A34A", bio: "Developer. Builds stories and verifies them.", enabled: true }
  ];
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

  // src/status.ts
  var root = document.querySelector("#root");
  if (!root) throw new Error("Status root is missing");
  var rootEl = root;
  var MASCOT = AVATARS.bmad ?? "";
  var personas = PERSONA_DEFS.map((x) => ({ ...x }));
  var exampleActive = false;
  var cardCount = 0;
  function avatarHtml(persona) {
    return `<span class="avatar">${AVATARS[persona.skill] ?? MASCOT}</span>`;
  }
  function render() {
    rootEl.innerHTML = `
    <div class="head"><span class="brand">${MASCOT}</span><strong>Penny's Mad Chamber</strong></div>
    <p class="muted" id="status-line">${exampleActive ? "Example board" : `${cardCount} artifacts`}</p>
    <div class="agents" id="agents"></div>
    <div class="row"><input id="goal" placeholder="What do you want to change?" /><button type="button" id="send" class="primary">Send</button></div>
    <div class="row">
      <button type="button" data-wf="annoyed">Just build it</button>
      <button type="button" data-wf="plan">Plan first</button>
      <button type="button" data-wf="review">Review</button>
    </div>`;
    const row = rootEl.querySelector("#agents");
    for (const persona of personas) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = persona.enabled ? "" : "disabled";
      b.title = `${persona.name} \u2014 ${persona.role}`;
      b.innerHTML = avatarHtml(persona);
      b.addEventListener("click", () => void draftFor(persona));
      row.append(b);
    }
    const send = (workflowId) => {
      const goal = rootEl.querySelector("#goal")?.value.trim() ?? "";
      let prompt = "";
      let skill = "bmad-agent-dev";
      if (workflowId === "plan") {
        prompt = "Use madchamber-analyze then madchamber-plan for this. Stop after PRD for my review:\n\n";
        skill = "bmad-agent-pm";
      } else if (workflowId === "review") prompt = "Use madchamber-review (bmad-code-review) on the latest change against its story criteria:\n\n";
      else prompt = WORKFLOWS.find((w) => w.id === workflowId)?.prompt ?? WORKFLOWS[0].prompt;
      void host.compose({ text: prompt + goal, mode: "append" }).then(() => host.toast({ kind: "success", message: "Draft placed in the current chat. Send it to run." })).catch(() => host.toast({ kind: "error", message: "No chat is open. Open a session, then try again." }));
    };
    rootEl.querySelector("#send").addEventListener("click", () => send("fast-lane"));
    rootEl.querySelector("#goal").addEventListener("keydown", (e) => {
      if (e.key === "Enter") send("fast-lane");
    });
    for (const b of [...rootEl.querySelectorAll("[data-wf]")]) b.addEventListener("click", () => send(b.dataset.wf));
  }
  async function draftFor(persona) {
    if (!persona.enabled) {
      await host.toast({ kind: "info", message: `${persona.name} is off \u2014 drafting with Penny (chief) instead.` });
    }
    const wf = WORKFLOWS.find((w) => w.skill === persona.skill);
    const prompt = wf?.prompt ?? `Use the ${persona.skill} skill as ${persona.name} (${persona.role}).

`;
    const goal = rootEl.querySelector("#goal")?.value.trim() ?? "";
    await host.compose({ text: prompt + goal, mode: "append" }).then(() => host.toast({ kind: "success", message: "Draft placed in the current chat. Send it to run." })).catch(() => host.toast({ kind: "error", message: "No chat is open. Open a session, then try again." }));
  }
  async function refresh() {
    try {
      const raw = JSON.parse((await host.readFile("_bmad-output/madchamber-agents.json")).content);
      if (Array.isArray(raw.agents)) {
        personas = PERSONA_DEFS.map((x) => ({ ...x }));
        for (const entry of raw.agents) {
          if (!entry || typeof entry.id !== "string") continue;
          const idx = personas.findIndex((x) => x.id === entry.id);
          if (idx >= 0) personas[idx] = { ...personas[idx], ...entry };
          else personas.push({ ...entry, enabled: entry.enabled !== false });
        }
      }
    } catch {
      personas = PERSONA_DEFS.map((x) => ({ ...x }));
    }
    let count = 0;
    try {
      const entries = (await host.listDir("_bmad-output")).entries;
      count = entries.filter((e) => e.kind === "file" || e.kind === "directory").length;
    } catch {
      count = 0;
    }
    cardCount = count;
    exampleActive = false;
    render();
    void host.setHeight(Math.min(320, 150 + Math.ceil(personas.length / 8) * 36)).catch(() => {
    });
  }
  var host = connectHost();
  host.onReady((ready) => {
    applyHostReady(ready, document.documentElement);
    document.documentElement.classList.add("oc-themed");
    rootEl.style.visibility = "visible";
  });
  void host.onDirectory(() => void refresh());
  void refresh();
})();
