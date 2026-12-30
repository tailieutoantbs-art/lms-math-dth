/* ============================================================================
 * TBS MATH UNIVERSE — ZERO-SECRET RBAC BRIDGE FOR EMBEDDED 3D GAMES
 * Syncs authenticated user / guest (free-play, no-save) state from parent app.
 * ============================================================================ */
(function (global) {
  'use strict';

  function parseBridgeState() {
    var params = new URLSearchParams(global.location.search || '');
    var isAuth = params.get('auth') === '1';
    var role = params.get('role') || (isAuth ? 'student' : 'guest');
    var name = params.get('name') || (isAuth ? 'Học sinh TBS' : 'Thí sinh Tự do');
    var uid = params.get('uid') || 'guest';
    var freeUnlock = params.get('freeUnlock') === '1';
    return { isAuth: isAuth, role: role, name: name, uid: uid, freeUnlock: freeUnlock };
  }

  var state = parseBridgeState();
  var STAFF_ROLES = { super_admin: true, dept_head: true, teacher: true, assistant: true };

  // Listen for live auth/role updates from parent React shell
  global.addEventListener('message', function (ev) {
    if (!ev || !ev.data || ev.data.type !== 'tbs-auth-sync') return;
    state = {
      isAuth: Boolean(ev.data.isAuth),
      role: String(ev.data.role || 'guest'),
      name: String(ev.data.name || 'Thí sinh Tự do'),
      uid: String(ev.data.uid || 'guest'),
      freeUnlock: Boolean(ev.data.freeUnlock),
    };
  });

  function getSession() {
    return {
      uid: state.uid,
      username: state.uid,
      fullName: state.name,
      role: state.isAuth ? state.role : 'student',
      isGuest: !state.isAuth,
      authenticated: state.isAuth,
    };
  }

  function canManageGames() {
    return Boolean(state.isAuth && STAFF_ROLES[state.role]);
  }

  function ensureStudentSession(callback) {
    if (typeof callback === 'function') {
      callback(getSession());
    }
    return true;
  }

  function recordPlayResult(payload) {
    // STRICT RBAC: Thí sinh tự do (chưa đăng nhập) không lưu kết quả!
    if (!state.isAuth) {
      return { saved: false, reason: 'free-candidate-no-save' };
    }
    try {
      if (global.parent && global.parent !== global) {
        global.parent.postMessage(
          {
            type: 'tbs-game-reward',
            payload: payload || {},
            uid: state.uid,
            timestamp: Date.now(),
          },
          '*'
        );
      }
    } catch (_) {
      // ignore cross-origin postMessage restrictions
    }
    return { saved: true };
  }

  function openLoginModal(opts) {
    try {
      if (global.parent && global.parent !== global) {
        global.parent.postMessage(
          {
            type: 'tbs-request-login',
            reason: (opts && opts.title) || 'Vui lòng đăng nhập tài khoản để sử dụng tính năng này.',
          },
          '*'
        );
        return;
      }
    } catch (_) {}
    alert((opts && opts.title) || 'Vui lòng bấm nút Đăng nhập ở góc trên bên phải của TBS Math Universe.');
  }

  function openStudentHistoryModal() {
    if (!state.isAuth) {
      openLoginModal({ title: 'Đăng nhập tài khoản Học sinh để xem & lưu lịch sử thành tích 3D!' });
      return;
    }
    alert('Hồ sơ đang đăng nhập: ' + state.name + ' (' + state.role + '). Điểm XP & Sao của bạn được đồng bộ trực tiếp lên Hồ sơ RPG TBS Math Universe!');
  }

  function getAppSettings() {
    return {
      schoolTitle: 'CLB VUI HỌC TOÁN TBS · Trường TH - THCS - THPT Thanh Bình',
      allowGuestPlay: true,
      freeUnlockAll3D: state.freeUnlock || canManageGames(),
      defaultRoomCode: 'TBS2026',
    };
  }

  function getFirebaseConfig() {
    return global.TBS_FIREBASE_CONFIG || {};
  }

  function getCloudConfig() {
    return { enabled: state.isAuth };
  }

  global.TBSAuth = {
    getSession: getSession,
    canManageGames: canManageGames,
    ensureStudentSession: ensureStudentSession,
    recordPlayResult: recordPlayResult,
    openLoginModal: openLoginModal,
    openStudentHistoryModal: openStudentHistoryModal,
    getAppSettings: getAppSettings,
    getFirebaseConfig: getFirebaseConfig,
    getCloudConfig: getCloudConfig,
  };
})(window);
