import { NativeBiometric } from '@capgo/capacitor-native-biometric';
import { App } from '@capacitor/app';

(() => {
  if (window.__luxwearNativeInjected) return;
  window.__luxwearNativeInjected = true;

  const SERVER = 'luxwear-admin';
  const AUTH_KEY = 'sb-hxyxwvpipnlxjyyoptyb-auth-token';
  const BACKGROUND_KEY = 'luxwear-native-background-at';
  const CANDIDATE_KEY = 'luxwear-native-biometric-candidate';
  const THREE_MINUTES = 180000;
  let refreshStartY = 0;
  let refreshArmed = false;
  let refreshBusy = false;
  let biometricAttemptStarted = false;

  const authExists = () => {
    try { return Boolean(sessionStorage.getItem(AUTH_KEY) || localStorage.getItem(AUTH_KEY)); }
    catch (_) { return false; }
  };

  const clearAuth = () => {
    try {
      sessionStorage.removeItem(AUTH_KEY);
      localStorage.removeItem(AUTH_KEY);
      sessionStorage.removeItem('luxwear-admin-current-view');
      sessionStorage.removeItem('luxwear-admin-scroll-y');
    } catch (_) {}
  };

  const loginUrl = () => {
    const url = new URL('./admin-login.html', location.href);
    url.searchParams.set('native_bio', '1');
    return url.href;
  };

  const isLoginPage = () => Boolean(document.getElementById('form') && document.getElementById('password'));

  async function credentialsSaved() {
    try {
      const result = await NativeBiometric.isCredentialsSaved({ server: SERVER });
      return Boolean(result?.isSaved);
    } catch (_) { return false; }
  }

  async function biometricLogin() {
    const error = document.getElementById('error');
    try {
      const available = await NativeBiometric.isAvailable({ useFallback: false });
      if (!available?.isAvailable) {
        if (error) { error.style.display = 'block'; error.textContent = 'البصمة غير متاحة على الجهاز. استخدم البريد الإلكتروني وكلمة المرور.'; }
        return false;
      }
      await NativeBiometric.verifyIdentity({
        reason: 'تأكيد هويتك لفتح لوحة إدارة LUX WEAR',
        title: 'تسجيل الدخول بالبصمة',
        subtitle: 'LUX WEAR',
        description: 'استخدم بصمة الإصبع أو وسيلة التحقق المدعومة على جهازك'
      });
      const saved = await NativeBiometric.getCredentials({ server: SERVER });
      if (!saved?.username || !saved?.password) throw new Error('لا توجد بيانات دخول محفوظة');

      // Authenticate directly in the background. Never copy credentials into the
      // visible login form; persist the Supabase session in its normal storage slot.
      const response = await fetch('https://hxyxwvpipnlxjyyoptyb.supabase.co/auth/v1/token?grant_type=password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': 'sb_publishable__jpC6S1gt3PYgGa-CLn_FA_1WdtqakK'
        },
        body: JSON.stringify({ email: saved.username.trim().toLowerCase(), password: saved.password })
      });
      const session = await response.json().catch(() => ({}));
      if (!response.ok || !session?.access_token || !session?.refresh_token || !session?.user) {
        throw new Error(session?.msg || session?.message || session?.error_description || 'تعذر التحقق من بيانات الدخول المحفوظة');
      }
      session.expires_at = session.expires_at || Math.floor(Date.now() / 1000) + Number(session.expires_in || 3600);
      sessionStorage.setItem(AUTH_KEY, JSON.stringify(session));
      sessionStorage.removeItem('luxwear-admin-current-view');
      sessionStorage.removeItem('luxwear-admin-scroll-y');
      location.replace(new URL('./admin-dashboard.html', location.href).href);
      return true;
    } catch (e) {
      console.warn('LUX WEAR biometric login:', e);
      if (error && !/cancel/i.test(String(e?.message || ''))) {
        error.style.display = 'block';
        error.textContent = 'تعذر تسجيل الدخول بالبصمة. يمكنك استخدام البريد الإلكتروني وكلمة المرور.';
      }
      return false;
    }
  }

  async function offerBiometricEnrollment() {
    if (isLoginPage()) return;
    let candidate;
    try {
      candidate = JSON.parse(sessionStorage.getItem(CANDIDATE_KEY) || 'null');
      sessionStorage.removeItem(CANDIDATE_KEY);
    } catch (_) {}
    if (!candidate?.username || !candidate?.password) return;
    // A biometric login already has saved credentials; never ask to enroll again
    // after the dashboard opens as a result of that same login.
    if (await credentialsSaved()) return;
    try {
      const available = await NativeBiometric.isAvailable({ useFallback: false });
      if (!available?.isAvailable) return;
      await NativeBiometric.verifyIdentity({
        reason: 'تفعيل تسجيل الدخول السريع إلى LUX WEAR',
        title: 'تفعيل الدخول بالبصمة',
        subtitle: 'مرة واحدة فقط',
        description: 'استخدم بصمتك لحفظ بيانات الدخول بشكل آمن على هذا الجهاز'
      });
      await NativeBiometric.setCredentials({
        username: candidate.username,
        password: candidate.password,
        server: SERVER
      });
    } catch (e) {
      console.info('LUX WEAR biometric enrollment skipped:', e);
    }
  }

  function setupLoginPage() {
    const form = document.getElementById('form');
    if (!form) return;

    const passkeyButton = document.querySelector('[data-passkey-mode="direct"]');
    if (passkeyButton) {
      passkeyButton.textContent = 'الدخول بالبصمة أو الوجه';
      passkeyButton.addEventListener('click', event => {
        event.preventDefault();
        event.stopImmediatePropagation();
        biometricLogin();
      }, true);
    }

    form.addEventListener('submit', () => {
      const username = document.getElementById('username')?.value?.trim();
      const password = document.getElementById('password')?.value;
      if (!username || !password) return;
      try { sessionStorage.setItem(CANDIDATE_KEY, JSON.stringify({ username, password })); } catch (_) {}
    }, true);

    // Whenever the native app presents its login screen and credentials are
    // stored in Android Keystore, invoke biometric verification automatically.
    // The per-page guard prevents duplicate prompts from lifecycle callbacks.
    if (!biometricAttemptStarted) {
      biometricAttemptStarted = true;
      credentialsSaved().then(saved => {
        if (saved && isLoginPage()) {
          setTimeout(() => {
            if (isLoginPage()) biometricLogin();
          }, 650);
        }
      });
    }
  }

  function setupPullToRefresh() {
    if (document.getElementById('luxwear-native-refresh-indicator')) return;
    const indicator = document.createElement('div');
    indicator.id = 'luxwear-native-refresh-indicator';
    // Match the single, almost-complete circular refresh arrow from the
    // user's reference video (not the two-arrow sync symbol).
    indicator.innerHTML = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M23.9 17.1a10.8 10.8 0 1 1-3.1-9.4" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/><path d="M20.3 3.9 21 8.3 16.7 7.4" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    Object.assign(indicator.style, {
      position: 'fixed', top: '0', left: '50%', width: '42px', height: '42px',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      transform: 'translate(-50%,-58px)', opacity: '0', zIndex: '999999',
      borderRadius: '50%', border: '1px solid #d49aa5',
      background: '#111215', color: '#f1d8dc',
      boxShadow: '0 4px 18px #0007', transition: 'none',
      pointerEvents: 'none', boxSizing: 'border-box'
    });
    const svg = indicator.querySelector('svg');
    Object.assign(svg.style, { width: '23px', height: '23px', display: 'block', transformOrigin: '50% 50%' });
    const spinStyle = document.createElement('style');
    spinStyle.textContent = '@keyframes luxwearRefreshSpin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}';
    document.head.appendChild(spinStyle);
    document.body.appendChild(indicator);

    document.addEventListener('touchstart', event => {
      if (window.scrollY > 2 || refreshBusy || event.touches.length !== 1) return;
      refreshStartY = event.touches[0].clientY;
      refreshArmed = refreshStartY < 150;
    }, { passive: true });

    document.addEventListener('touchmove', event => {
      if (!refreshArmed || refreshBusy || event.touches.length !== 1 || window.scrollY > 2) return;
      const distance = Math.max(0, event.touches[0].clientY - refreshStartY);
      if (distance > 2) {
        const pull = Math.min(1, distance / 96);
        const travel = Math.min(18, Math.max(0, distance * 0.48 - 58));
        indicator.style.transform = 'translate(-50%,' + travel + 'px)';
        indicator.style.opacity = String(Math.min(1, distance / 70));
        // The reference arrow progressively turns counter-clockwise as it drops.
        svg.style.transform = 'rotate(' + (-pull * 360) + 'deg)';
        if (distance > 88) event.preventDefault();
      }
    }, { passive: false });

    const hideIndicator = () => {
      indicator.style.transition = 'transform .18s ease, opacity .18s ease';
      indicator.style.transform = 'translate(-50%,-58px)';
      indicator.style.opacity = '0';
      svg.style.animation = 'none';
      svg.style.transform = 'rotate(0deg)';
    };
    const finish = event => {
      if (!refreshArmed) return;
      const distance = event.changedTouches?.[0]?.clientY - refreshStartY;
      refreshArmed = false;
      if (distance > 88 && window.scrollY <= 2 && !refreshBusy) {
        refreshBusy = true;
        // Keep the exact reference arrow and spin it continuously after release.
        indicator.style.transition = 'transform .18s ease, opacity .12s ease';
        indicator.style.transform = 'translate(-50%,18px)';
        indicator.style.opacity = '1';
        svg.style.transform = 'none';
        svg.style.animation = 'luxwearRefreshSpin .72s linear infinite';
        setTimeout(() => location.reload(), 180);
      } else {
        hideIndicator();
      }
    };
    document.addEventListener('touchend', finish, { passive: true });
    document.addEventListener('touchcancel', () => {
      refreshArmed = false;
      if (!refreshBusy) hideIndicator();
    }, { passive: true });
  }

  async function enforceColdStart() {
    const cold = Boolean(window.__LUXWEAR_COLD_START);
    let backgroundAt = 0;
    try { backgroundAt = Number(localStorage.getItem(BACKGROUND_KEY) || 0); } catch (_) {}
    const expired = backgroundAt && Date.now() - backgroundAt >= THREE_MINUTES;
    try { localStorage.removeItem(BACKGROUND_KEY); } catch (_) {}

    if (expired && authExists()) {
      clearAuth();
      if (!isLoginPage()) {
        location.replace(loginUrl());
        return true;
      }
    }
    if (cold && authExists() && await credentialsSaved()) {
      clearAuth();
      if (!isLoginPage()) {
        location.replace(loginUrl());
        return true;
      }
    }
    return false;
  }

  App.addListener('appStateChange', async ({ isActive }) => {
    if (!isActive) {
      try { localStorage.setItem(BACKGROUND_KEY, String(Date.now())); } catch (_) {}
      return;
    }
    let backgroundAt = 0;
    try { backgroundAt = Number(localStorage.getItem(BACKGROUND_KEY) || 0); } catch (_) {}
    try { localStorage.removeItem(BACKGROUND_KEY); } catch (_) {}
    if (backgroundAt && Date.now() - backgroundAt >= THREE_MINUTES) {
      clearAuth();
      if (!isLoginPage()) location.replace(loginUrl());
      else if (await credentialsSaved()) setTimeout(() => biometricLogin(), 300);
    }
  }).catch(e => console.warn('LUX WEAR app lifecycle:', e));

  // A deliberate logout also disables saved biometric login on this device.
  document.addEventListener('click', event => {
    const logout = event.target.closest('.logout-btn');
    if (!logout) return;
    const before = authExists();
    setTimeout(async () => {
      if (before && !authExists()) {
        try { await NativeBiometric.deleteCredentials({ server: SERVER }); } catch (_) {}
      }
    }, 900);
  }, true);

  setupPullToRefresh();
  offerBiometricEnrollment();
  enforceColdStart().then(redirected => { if (!redirected) setupLoginPage(); });
})();
