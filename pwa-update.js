/* Ngọc Hạp Thông Thư - cơ chế cập nhật tự động có thông báo (PWA V1.2)
 * Không liên quan tới thuật toán tra cứu trong app.js.
 *
 * Luồng chạy:
 *  1. Mở ứng dụng có Internet -> tự kiểm tra bản mới (và kiểm tra lại khi quay lại ứng dụng / có mạng trở lại / mỗi giờ).
 *  2. Có bản mới -> trình duyệt tự tải các tệp về nền (service worker ở trạng thái "chờ").
 *  3. Tải xong -> hiện thông báo.
 *  4. "Cập nhật ngay" -> kích hoạt bản mới và tải lại trang.
 *  5. "Để sau"        -> ẩn thông báo; bản mới vẫn chờ sẵn và được nhắc lại ở lần mở sau.
 *  6. Không có Internet -> không kiểm tra, tiếp tục dùng bản offline đã cài.
 */
(function () {
  'use strict';

  var CURRENT_VERSION = self.APP_VERSION || '';
  var AUTO_CHECK_INTERVAL = 60 * 60 * 1000; // kiểm tra lại mỗi 60 phút khi ứng dụng đang mở
  var MIN_GAP_BETWEEN_CHECKS = 5 * 60 * 1000; // tránh kiểm tra dồn dập khi chuyển qua lại ứng dụng
  var RELOAD_FALLBACK_MS = 6000;

  var $ = function (id) { return document.getElementById(id); };
  var banner = $('updateBanner');
  var bannerMessage = $('updateBannerMessage');
  var btnNow = $('updateNowBtn');
  var btnLater = $('updateLaterBtn');
  var footerStatus = $('appUpdateStatus');
  var footerBtn = $('appCheckUpdateBtn');
  var footerVersion = $('appVersionText');

  var registration = null;
  var pendingWorker = null; // bản mới đã tải xong, đang chờ kích hoạt
  var pendingVersion = '';
  var userRequestedUpdate = false;
  var reloading = false;
  var dismissedThisSession = false;
  var lastCheckAt = 0;
  var hadController = false;

  if (footerVersion) footerVersion.textContent = CURRENT_VERSION ? 'Phiên bản ' + CURRENT_VERSION : '';

  if (!('serviceWorker' in navigator)) {
    if (footerBtn) footerBtn.hidden = true;
    return;
  }
  hadController = !!navigator.serviceWorker.controller;

  /* ---------- Hiển thị trạng thái ở chân trang ---------- */
  var MESSAGES = {
    idle: '',
    checking: 'Đang kiểm tra cập nhật…',
    downloading: 'Đang tải bản cập nhật ở chế độ nền…',
    latest: 'Bạn đang dùng bản mới nhất.',
    offline: 'Đang ngoại tuyến – tiếp tục dùng bản đã cài.',
    error: 'Chưa kiểm tra được cập nhật, vui lòng thử lại sau.'
  };

  function setStatus(state) {
    if (!footerStatus || !footerBtn) return;
    if (state === 'ready') {
      footerStatus.textContent = pendingVersion ? 'Đã tải xong bản ' + pendingVersion + '.' : 'Đã tải xong bản cập nhật.';
      footerBtn.textContent = 'Cập nhật ngay';
      footerBtn.dataset.action = 'apply';
      footerBtn.disabled = false;
      return;
    }
    footerStatus.textContent = MESSAGES[state] || '';
    footerBtn.textContent = 'Kiểm tra cập nhật';
    footerBtn.dataset.action = 'check';
    footerBtn.disabled = (state === 'checking' || state === 'downloading');
  }

  /* ---------- Thông báo cập nhật ---------- */
  function askWorkerVersion(worker) {
    return new Promise(function (resolve) {
      var done = false;
      var finish = function (value) { if (!done) { done = true; resolve(value); } };
      try {
        var channel = new MessageChannel();
        channel.port1.onmessage = function (e) { finish(e.data && e.data.version ? e.data.version : ''); };
        worker.postMessage({ type: 'GET_VERSION' }, [channel.port2]);
      } catch (error) { finish(''); }
      setTimeout(function () { finish(''); }, 1500);
    });
  }

  function showBanner() {
    if (!banner) return;
    if (bannerMessage) {
      bannerMessage.textContent = pendingVersion
        ? 'Phiên bản ' + pendingVersion + ' đã được tải sẵn. Cập nhật để dùng bản mới nhất.'
        : 'Bản mới đã được tải sẵn. Cập nhật để dùng bản mới nhất.';
    }
    if (btnNow) { btnNow.disabled = false; btnNow.textContent = 'Cập nhật ngay'; }
    if (btnLater) btnLater.disabled = false;
    banner.hidden = false;
    // Kích hoạt hiệu ứng trượt vào ở khung hình kế tiếp.
    requestAnimationFrame(function () { banner.classList.add('upd-show'); });
  }

  function hideBanner() {
    if (!banner) return;
    banner.classList.remove('upd-show');
    setTimeout(function () { if (!banner.classList.contains('upd-show')) banner.hidden = true; }, 250);
  }

  function onUpdateReady(worker) {
    if (!worker) return;
    var isNewWorker = pendingWorker !== worker;
    pendingWorker = worker;
    if (isNewWorker) pendingVersion = '';
    setStatus('ready');
    askWorkerVersion(worker).then(function (version) {
      if (version && pendingWorker === worker) {
        pendingVersion = version;
        setStatus('ready');
      }
      // Đã chọn "Để sau" trong lần mở này thì không bật lại thông báo; vẫn còn nút ở chân trang.
      if (!dismissedThisSession) showBanner();
    });
  }

  function applyUpdate() {
    var worker = (registration && registration.waiting) || pendingWorker;
    if (!worker) { setStatus('idle'); return; }
    userRequestedUpdate = true;
    if (btnNow) { btnNow.disabled = true; btnNow.textContent = 'Đang cập nhật…'; }
    if (btnLater) btnLater.disabled = true;
    if (footerBtn) footerBtn.disabled = true;
    worker.postMessage({ type: 'SKIP_WAITING' });
    // Dự phòng: nếu vì lý do nào đó không nhận được controllerchange thì vẫn tải lại.
    setTimeout(function () { reloadOnce(); }, RELOAD_FALLBACK_MS);
  }

  function reloadOnce() {
    if (reloading) return;
    reloading = true;
    window.location.reload();
  }

  /* ---------- Theo dõi quá trình tải bản mới ---------- */
  function trackInstalling(worker) {
    if (!worker) return;
    if (navigator.serviceWorker.controller) setStatus('downloading'); // lần cài đầu tiên không phải "cập nhật"
    worker.addEventListener('statechange', function () {
      if (worker.state === 'installed') {
        // Chỉ coi là "cập nhật" khi đã có bản đang chạy; lần cài đầu tiên không cần hỏi.
        if (navigator.serviceWorker.controller) onUpdateReady(registration.waiting || worker);
        else setStatus('idle');
      } else if (worker.state === 'redundant' && !registration.waiting) {
        // Tải thất bại (mạng yếu, thiếu tệp...). Bản đang dùng vẫn nguyên vẹn, lần kiểm tra sau sẽ thử lại.
        setStatus(navigator.onLine ? 'error' : 'offline');
      }
    });
  }

  /* ---------- Kiểm tra cập nhật ---------- */
  function checkForUpdate(manual) {
    if (!registration) return Promise.resolve();
    if (!navigator.onLine) {
      if (manual) setStatus('offline');
      return Promise.resolve();
    }
    if (registration.waiting && navigator.serviceWorker.controller) {
      if (manual) dismissedThisSession = false;
      onUpdateReady(registration.waiting);
      return Promise.resolve();
    }
    if (registration.installing) { setStatus('downloading'); return Promise.resolve(); }

    lastCheckAt = Date.now();
    if (manual) setStatus('checking');
    return registration.update().then(function () {
      if (registration.waiting && navigator.serviceWorker.controller) onUpdateReady(registration.waiting);
      else if (registration.installing) setStatus('downloading');
      else setStatus(manual ? 'latest' : 'idle');
    }).catch(function () {
      // Mất mạng hoặc máy chủ không phản hồi: im lặng, vẫn dùng bản offline.
      setStatus(manual ? (navigator.onLine ? 'error' : 'offline') : 'idle');
    });
  }

  function autoCheck() {
    if (Date.now() - lastCheckAt < MIN_GAP_BETWEEN_CHECKS) return;
    checkForUpdate(false);
  }

  /* ---------- Sự kiện giao diện ---------- */
  if (btnNow) btnNow.addEventListener('click', applyUpdate);
  if (btnLater) btnLater.addEventListener('click', function () {
    dismissedThisSession = true;
    hideBanner();
  });
  if (footerBtn) footerBtn.addEventListener('click', function () {
    if (footerBtn.dataset.action === 'apply') applyUpdate();
    else checkForUpdate(true);
  });

  navigator.serviceWorker.addEventListener('controllerchange', function () {
    // Bản mới vừa được kích hoạt -> tải lại để HTML/CSS/JS đều là bản mới.
    // Lần cài đặt đầu tiên (chưa có bản cũ) không cần tải lại.
    if (hadController || userRequestedUpdate) reloadOnce();
  });

  /* ---------- Khởi động ---------- */
  function init() {
    navigator.serviceWorker.register('./service-worker.js', { updateViaCache: 'none' }).then(function (reg) {
      registration = reg;

      reg.addEventListener('updatefound', function () {
        if (reg.installing) trackInstalling(reg.installing);
      });

      // Bản mới đã tải xong từ lần mở trước nhưng chưa kích hoạt -> nhắc lại.
      if (reg.waiting && navigator.serviceWorker.controller) onUpdateReady(reg.waiting);
      else if (reg.installing) trackInstalling(reg.installing);

      // (1) Mở ứng dụng có Internet -> kiểm tra ngay.
      if (navigator.onLine) checkForUpdate(false);
      else if (!pendingWorker) setStatus('offline');

      window.addEventListener('online', function () { checkForUpdate(false); });
      window.addEventListener('offline', function () { setStatus(pendingWorker ? 'ready' : 'offline'); });
      document.addEventListener('visibilitychange', function () {
        if (document.visibilityState === 'visible') autoCheck();
      });
      setInterval(autoCheck, AUTO_CHECK_INTERVAL);
    }).catch(function (error) {
      console.warn('Không thể đăng ký chế độ ngoại tuyến:', error);
      setStatus('idle');
    });
  }

  if (document.readyState === 'complete') init();
  else window.addEventListener('load', init);
})();
