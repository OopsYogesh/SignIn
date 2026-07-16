/* =========================================================
   NORTHGATE — AUTHENTICATION PAGE SCRIPT (jQuery + JS)
   ========================================================= */

$(document).ready(function() {



  /* ---------------------------------------------------------
     2. OTP REVERSE COUNTDOWN TIMER (Bug 2 Fix)
  --------------------------------------------------------- */
  let registerTimerInterval = null;
  let forgotTimerInterval = null;

  function startCountdown(duration, $displayElement) {
    let timer = duration; // seconds me
    
    function updateDisplay() {
      let minutes = Math.floor(timer / 60);
      let seconds = timer % 60;

      minutes = minutes < 10 ? "0" + minutes : minutes;
      seconds = seconds < 10 ? "0" + seconds : seconds;

      $displayElement.text(minutes + ":" + seconds);

      if (--timer < 0) {
        clearInterval(registerTimerInterval);
        clearInterval(forgotTimerInterval);
        $displayElement.text("00:00 (Expired)");
      }
    }

    updateDisplay();
    return setInterval(updateDisplay, 1000);
  }


  /* ---------------------------------------------------------
     3. AUTH CARD — panel + tab navigation
  --------------------------------------------------------- */
  function showPanel(target) {
    $('.auth-panel').each(function() {
      $(this).toggleClass('is-active', $(this).data('panel') === target);
    });

    // Switch to default step when going to register tab
    if (target === 'register') {
      showRegisterStep('email');
    }

    // Forgot Password Flow ke general OTP panel ka timer handle karein
    if (target === 'otp') {
      clearInterval(forgotTimerInterval);
      if ($('#forgotOtpTimer').length === 0) {
        $('#panel-otp .auth-panel__header').append(
          '<div class="otp-timer-container" style="margin-top:8px; font-weight:600; color:var(--color-error);">OTP Valid for: <span id="forgotOtpTimer">05:00</span></div>'
        );
      }
      forgotTimerInterval = startCountdown(300, $('#forgotOtpTimer')); // 5 Minutes = 300 Sec
    } else {
      clearInterval(forgotTimerInterval);
    }

    const hasTab = (target === 'login' || target === 'register');
    $('.auth-tab').each(function() {
      const isMatch = $(this).data('target') === target;
      $(this).toggleClass('is-active', isMatch).attr('aria-selected', String(isMatch));
    });

    const $heading = $(`#panel-${target} .auth-panel__header h2`);
    if ($heading.length) {
      $heading.focus();
    }
  }

  function showRegisterStep(stepName) {
    $('.register-step').each(function() {
      $(this).toggleClass('is-active', $(this).attr('id') === `register-step-${stepName}`);
    });

    // Registration Flow ke OTP step ka timer handle karein
    if (stepName === 'otp') {
      clearInterval(registerTimerInterval);
      if ($('#registerOtpTimer').length === 0) {
        $('#register-step-otp .auth-panel__header').append(
          '<div class="otp-timer-container" style="margin-top:8px; font-weight:600; color:var(--color-error);">OTP Valid for: <span id="registerOtpTimer">05:00</span></div>'
        );
      }
      registerTimerInterval = startCountdown(300, $('#registerOtpTimer')); // 5 Minutes = 300 Sec
    } else {
      clearInterval(registerTimerInterval);
    }
  }

  // Tab click event
  $('.auth-tab').on('click', function() {
    showPanel($(this).data('target'));
  });

  // Global Navigation buttons click handler
  // FIX (Bug 1 & 3): Excluded '.toggle-password' so eye icons don't hide popups
  $('.auth-card [data-target]').not('.toggle-password').not('.auth-tab').on('click', function() {
    showPanel($(this).data('target'));
  });


  /* ---------------------------------------------------------
     4. PASSWORD SHOW / HIDE TOGGLE (Bug 1 & 3 Core Fix)
  --------------------------------------------------------- */
  $('.toggle-password').on('click', function(e) {
    e.preventDefault(); // Default behavior stop karein
    const targetId = $(this).data('target');
    const $input = $('#' + targetId);

    if (!$input.length) return;

    const isHidden = $input.attr('type') === 'password';
    $input.attr('type', isHidden ? 'text' : 'password');
    $(this).attr('aria-label', isHidden ? 'Hide password' : 'Show password');
  });


  /* ---------------------------------------------------------
     5. OTP INPUTS — Auto-focus & Navigation
  --------------------------------------------------------- */
  function setupOtpNavigation($groupElement) {
    if (!$groupElement.length) return;
    const $inputs = $groupElement.find('.otp-input');

    $inputs.on('input', function(e) {
      const value = $(this).val().replace(/[^0-9]/g, '');
      $(this).val(value.slice(-1));

      clearFieldError($groupElement, $groupElement.attr('id'));

      const index = $inputs.index(this);
      if (value && index < $inputs.length - 1) {
        $inputs.eq(index + 1).focus();
      }
    });

    $inputs.on('keydown', function(e) {
      const index = $inputs.index(this);
      if (e.key === 'Backspace' && !$(this).val() && index > 0) {
        $inputs.eq(index - 1).focus();
      }
      if (e.key === 'ArrowLeft' && index > 0) {
        $inputs.eq(index - 1).focus();
      }
      if (e.key === 'ArrowRight' && index < $inputs.length - 1) {
        $inputs.eq(index + 1).focus();
      }
    });

    $inputs.on('paste', function(e) {
      e.preventDefault();
      const pasted = (e.originalEvent.clipboardData || window.clipboardData)
        .getData('text')
        .replace(/[^0-9]/g, '')
        .slice(0, $inputs.length);

      pasted.split('').forEach((char, i) => {
        if ($inputs.eq(i).length) $inputs.eq(i).val(char);
      });

      const nextIndex = Math.min(pasted.length, $inputs.length - 1);
      $inputs.eq(nextIndex).focus();
    });
  }

  setupOtpNavigation($('#otpGroup'));
  setupOtpNavigation($('#regOtpGroup'));


  /* ---------------------------------------------------------
     6. VALIDATION HELPERS
  --------------------------------------------------------- */
  const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const PHONE_REGEX = /^[\d\s\-().+]{7,15}$/;

  function setFieldError($input, key, message) {
    $input.addClass('is-invalid');
    $(`[data-error-for="${key}"]`).text(message);
  }

  function clearFieldError($input, key) {
    $input.removeClass('is-invalid');
    $(`[data-error-for="${key}"]`).text('');
  }

  $('.auth-form input, .auth-form select').on('input change', function() {
    const key = $(this).attr('id');
    if (key) clearFieldError($(this), key);
  });


  /* ---------------------------------------------------------
     7. TOAST NOTIFICATIONS
  --------------------------------------------------------- */
  let toastTimer = null;
  function showToast(message, type = 'success') {
    const $toast = $('#toast');
    if (!$toast.length) return;
    clearTimeout(toastTimer);

    $toast.text(message).removeClass('is-success is-error')
          .addClass(type === 'error' ? 'is-error' : 'is-success')
          .addClass('is-visible');

    toastTimer = setTimeout(() => {
      $toast.removeClass('is-visible');
    }, 3200);
  }


  /* ---------------------------------------------------------
     8. LOGIN FORM
  --------------------------------------------------------- */
  $('#loginForm').on('submit', function(e) {
    e.preventDefault();
    let isValid = true;

    const $email = $('#loginEmail');
    const $password = $('#loginPassword');

    if (!EMAIL_REGEX.test($email.val().trim())) {
      setFieldError($email, 'loginEmail', 'Please enter a valid email address.');
      isValid = false;
    }

    if ($password.val().length < 6) {
      setFieldError($password, 'loginPassword', 'Password must be at least 6 characters.');
      isValid = false;
    }

    if (!isValid) return;

    const $submitBtn = $(this).find('button[type="submit"]');
    setLoading($submitBtn, true);

    setTimeout(() => {
      setLoading($submitBtn, false);
      showToast('Login successful! Redirecting to your dashboard…', 'success');
      $('#loginForm')[0].reset();
    }, 1200);
  });


  /* ---------------------------------------------------------
     9. REGISTER FLOWS
  --------------------------------------------------------- */
  let userRegisterEmail = "";

  // Step 1: Email Submit
  $('#registerEmailForm').on('submit', function(e) {
    e.preventDefault();
    const $emailInput = $('#registerEmail');

    if (!EMAIL_REGEX.test($emailInput.val().trim())) {
      setFieldError($emailInput, 'registerEmail', 'Please enter a valid email address.');
      return;
    }

    userRegisterEmail = $emailInput.val().trim();
    const $submitBtn = $(this).find('button[type="submit"]');
    setLoading($submitBtn, true);

    setTimeout(() => {
      setLoading($submitBtn, false);
      showToast(`Verification code sent to ${userRegisterEmail}`, 'success');
      showRegisterStep('otp'); // Go to OTP
    }, 1200);
  });

  // Step 2: OTP Submit
  $('#registerOtpForm').on('submit', function(e) {
    e.preventDefault();
    const $otpInputs = $('#regOtpGroup .otp-input');
    const code = $otpInputs.map(function() { return $(this).val(); }).get().join('');

    if (code.length < 6) {
      $otpInputs.addClass('is-invalid');
      $('[data-error-for="regOtpGroup"]').text('Please enter the complete 6-digit code.');
      return;
    }

    const $submitBtn = $(this).find('button[type="submit"]');
    setLoading($submitBtn, true);

    setTimeout(() => {
      setLoading($submitBtn, false);
      showToast('Email verified successfully!', 'success');
      $('#verifiedEmailDisplay').val(userRegisterEmail);
      showRegisterStep('details'); // Go to Details
    }, 1200);
  });

  // Resend OTP
  $('#regResendOtp').on('click', function() {
    const $btn = $(this);
    $btn.prop('disabled', true);
    let seconds = 30;
    const originalText = $btn.text();
    $btn.text(`Resend in ${seconds}s`);

    const countdown = setInterval(() => {
      seconds -= 1;
      $btn.text(`Resend in ${seconds}s`);

      if (seconds <= 0) {
        clearInterval(countdown);
        $btn.prop('disabled', false).text(originalText);
      }
    }, 1000);

    showToast(`A new verification code has been sent to ${userRegisterEmail}`, 'success');
    showRegisterStep('otp'); // Expiry timer reset for new OTP
  });

  // Step 3: Complete Profile Details (Bug 4 Fix)
  $('#registerDetailsForm').on('submit', function(e) {
    e.preventDefault();
    let isValid = true;

    const $firstName = $('#firstName');
    const $lastName = $('#lastName');
    const $phone = $('#phone');
    const $province = $('#province');
    const $password = $('#registerPassword');
    const $confirmPassword = $('#confirmPassword');
    const $acceptTerms = $('#acceptTerms');

    if (!$firstName.val().trim()) {
      setFieldError($firstName, 'firstName', 'First name is required.');
      isValid = false;
    }
    if (!$lastName.val().trim()) {
      setFieldError($lastName, 'lastName', 'Last name is required.');
      isValid = false;
    }
    if (!PHONE_REGEX.test($phone.val().trim())) {
      setFieldError($phone, 'phone', 'Please enter a valid phone number.');
      isValid = false;
    }
    if (!$province.val()) {
      setFieldError($province, 'province', 'Please select your province.');
      isValid = false;
    }
    if ($password.val().length < 8) {
      setFieldError($password, 'registerPassword', 'Password must be at least 8 characters.');
      isValid = false;
    }
    if ($confirmPassword.val() !== $password.val() || !$confirmPassword.val()) {
      setFieldError($confirmPassword, 'confirmPassword', 'Passwords do not match.');
      isValid = false;
    }
    
    // BUG 4 Check: Terms and Conditions Validation 
    if (!$acceptTerms.is(':checked')) {
      $('[data-error-for="acceptTerms"]').text('You must accept the Terms & Conditions to continue.');
      isValid = false;
    } else {
      $('[data-error-for="acceptTerms"]').text('');
    }

    if (!isValid) return;

    const $submitBtn = $(this).find('button[type="submit"]');
    setLoading($submitBtn, true);

    setTimeout(() => {
      setLoading($submitBtn, false);
      showToast('Registration complete! Please login with your new credentials.', 'success');
      
      $('#registerEmailForm')[0].reset();
      $('#registerOtpForm')[0].reset();
      $('#registerDetailsForm')[0].reset();

      showPanel('login');
    }, 1200);
  });

  // Clear terms error live on toggle
  $('#acceptTerms').on('change', function() {
    if ($(this).is(':checked')) {
      $('[data-error-for="acceptTerms"]').text('');
    }
  });


  /* ---------------------------------------------------------
     10. FORGOT PASSWORD FLOW
  --------------------------------------------------------- */
  $('#forgotForm').on('submit', function(e) {
    e.preventDefault();
    const $email = $('#forgotEmail');

    if (!EMAIL_REGEX.test($email.val().trim())) {
      setFieldError($email, 'forgotEmail', 'Please enter a valid email address.');
      return;
    }

    const $submitBtn = $(this).find('button[type="submit"]');
    setLoading($submitBtn, true);

    setTimeout(() => {
      setLoading($submitBtn, false);
      showToast(`A 6-digit code was sent to ${$email.val().trim()}`, 'success');
      $('#forgotForm')[0].reset();
      showPanel('otp');
    }, 1200);
  });

  $('#otpForm').on('submit', function(e) {
    e.preventDefault();
    const $otpInputs = $('#otpGroup .otp-input');
    const code = $otpInputs.map(function() { return $(this).val(); }).get().join('');

    if (code.length < 6) {
      $otpInputs.addClass('is-invalid');
      $('[data-error-for="otpGroup"]').text('Please enter the complete 6-digit code.');
      return;
    }

    const $submitBtn = $(this).find('button[type="submit"]');
    setLoading($submitBtn, true);

    setTimeout(() => {
      setLoading($submitBtn, false);
      showToast('Code verified successfully!', 'success');
      $otpInputs.val('');
      showPanel('reset');
    }, 1200);
  });

  $('#resendOtp').on('click', function() {
    const $btn = $(this);
    $btn.prop('disabled', true);
    let seconds = 30;
    const originalText = $btn.text();
    $btn.text(`Resend in ${seconds}s`);

    const countdown = setInterval(() => {
      seconds -= 1;
      $btn.text(`Resend in ${seconds}s`);

      if (seconds <= 0) {
        clearInterval(countdown);
        $btn.prop('disabled', false).text(originalText);
      }
    }, 1000);

    showToast('A new verification code has been sent.', 'success');
    showPanel('otp'); // Restart general OTP timer
  });


  /* ---------------------------------------------------------
     11. RESET PASSWORD FORM
  --------------------------------------------------------- */
  $('#resetForm').on('submit', function(e) {
    e.preventDefault();
    let isValid = true;

    const $newPassword = $('#newPassword');
    const $confirmNewPassword = $('#confirmNewPassword');

    if ($newPassword.val().length < 8) {
      setFieldError($newPassword, 'newPassword', 'Password must be at least 8 characters.');
      isValid = false;
    }
    if ($confirmNewPassword.val() !== $newPassword.val() || !$confirmNewPassword.val()) {
      setFieldError($confirmNewPassword, 'confirmNewPassword', 'Passwords do not match.');
      isValid = false;
    }

    if (!isValid) return;

    const $submitBtn = $(this).find('button[type="submit"]');
    setLoading($submitBtn, true);

    setTimeout(() => {
      setLoading($submitBtn, false);
      showToast('Password updated successfully! Please log in.', 'success');
      $('#resetForm')[0].reset();
      showPanel('login');
    }, 1200);
  });


  /* ---------------------------------------------------------
     12. BUTTON LOADING STATE
  --------------------------------------------------------- */
  function setLoading($button, isLoading) {
    if (!$button.length) return;

    if (isLoading) {
      $button.data('originalText', $button.text());
      $button.text('Please wait…').prop('disabled', true);
    } else {
      $button.text($button.data('originalText') || $button.text()).prop('disabled', false);
    }
  }

  /* ---------------------------------------------------------
     13. INITIAL STATE
  --------------------------------------------------------- */
  showPanel('login');

});