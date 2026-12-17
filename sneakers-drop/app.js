(() => {
  const STAGE_W = 581;
  const STAGE_H = 908;
  const AVATAR_STEP = 168.622 + 8.474; // 177.096px

  const stageScaler = document.getElementById("stageScaler");
  const phoneShell = document.getElementById("phoneShell");
  const brandLogo = document.getElementById("brandLogo");
  const settingsBtn = document.getElementById("settingsBtn");
  const morphAvatar = document.getElementById("morphAvatar");

  const screen1 = document.getElementById("screen1");
  const s1Title = document.getElementById("s1Title");
  const s1Subtitle = document.getElementById("s1Subtitle");
  const carouselViewport = document.getElementById("carouselViewport");
  const carouselTrack = document.getElementById("carouselTrack");
  const alienSlot = document.getElementById("alienSlot");
  const otherAvatars = Array.from(
    carouselTrack.querySelectorAll(".avatar-item:not(.avatar-alien-slot)")
  );
  const avatarLabelWrap = document.getElementById("avatarLabelWrap");
  const avatarLabel = document.getElementById("avatarLabel");
  const s1Dots = document.getElementById("s1Dots");
  const dotCircles = [
    document.getElementById("dotC0"),
    document.getElementById("dotC1"),
    document.getElementById("dotC2"),
    document.getElementById("dotC3"),
  ];
  const dotPill = document.getElementById("dotPill");
  const s1Hint = document.getElementById("s1Hint");
  const ctaBtn = document.getElementById("ctaBtn");
  const touchFinger = document.getElementById("touchFinger");

  const screen2 = document.getElementById("screen2");
  const s2Lines = Array.from(document.querySelectorAll(".s2-line"));
  const dropCardBg = document.getElementById("dropCardBg");
  const statsPill = document.getElementById("statsPill");
  const dropPrice = document.getElementById("dropPrice");
  const sneakerWrap = document.getElementById("sneakerWrap");
  const sneakerRocker = document.getElementById("sneakerRocker");
  const dropTitle = document.getElementById("dropTitle");
  const arrowBtn = document.getElementById("arrowBtn");

  const timerChars = Array.from(document.querySelectorAll(".timer-char"));
  const slotS1 = document.querySelector('[data-slot="s1"]');
  const slotS2 = document.querySelector('[data-slot="s2"]');
  const labelHours = document.getElementById("labelHours");
  const labelMinutes = document.getElementById("labelMinutes");
  const labelSeconds = document.getElementById("labelSeconds");

  // Dot layouts for each active avatar index (pure translateX, 86px total width)
  const DOT_LAYOUTS = {
    1: { circles: [0, 51, 65, 79], pill: 14 }, // Robot (left of center)
    2: { circles: [0, 14, 65, 79], pill: 28 }, // Alien (center)
    3: { circles: [0, 14, 28, 79], pill: 42 }, // Cat (right of center)
  };

  function setDotsInstant(index) {
    const layout = DOT_LAYOUTS[index];
    dotCircles.forEach((dot, i) => {
      gsap.set(dot, { x: layout.circles[i] });
    });
    gsap.set(dotPill, { x: layout.pill });
  }

  function animateDots(tl, position, index, duration) {
    const layout = DOT_LAYOUTS[index];
    dotCircles.forEach((dot, i) => {
      tl.to(
        dot,
        {
          x: layout.circles[i],
          duration,
          ease: "power2.inOut",
        },
        position
      );
    });
    tl.to(
      dotPill,
      {
        x: layout.pill,
        duration,
        ease: "power2.inOut",
      },
      position
    );
  }

  // 1. Fit 581x908 stage uniformly inside viewport
  function fitStage() {
    const scale = Math.min(
      window.innerWidth / STAGE_W,
      window.innerHeight / STAGE_H,
      1
    );
    stageScaler.style.transform = `scale(${scale})`;
  }
  window.addEventListener("resize", fitStage);
  fitStage();

  // 2. Split "ЛОВИ РЕДКИЙ ДРОП" into per-character 3D spans (no placeholder boxes)
  const headingChars = [];
  s2Lines.forEach((line) => {
    const text = line.dataset.text || "";
    line.textContent = "";
    for (const ch of text) {
      const span = document.createElement("span");
      span.className = "char-3d";
      span.textContent = ch;
      line.appendChild(span);
      headingChars.push(span);
    }
  });

  // Compute centered X offset for brandLogo in Screen 1
  function getLogoCenterX() {
    const innerW = phoneShell.clientWidth; // ~344.24px
    const logoW = brandLogo.offsetWidth;
    const targetLeft = (innerW - logoW) / 2;
    return targetLeft - 13.66;
  }

  let masterTl = null;
  let resetTl = null;
  let sneakerRockTl = null;
  let countdownCalls = [];

  function clearCountdown() {
    countdownCalls.forEach((dc) => dc.kill());
    countdownCalls = [];
  }

  function killRunningTweens() {
    clearCountdown();
    if (sneakerRockTl) {
      sneakerRockTl.kill();
      sneakerRockTl = null;
    }
    if (resetTl) {
      resetTl.kill();
      resetTl = null;
    }
    if (masterTl) {
      masterTl.kill();
      masterTl = null;
    }
    gsap.killTweensOf([
      brandLogo,
      settingsBtn,
      morphAvatar,
      screen1,
      screen2,
      s1Title,
      s1Subtitle,
      carouselViewport,
      carouselTrack,
      alienSlot,
      ...otherAvatars,
      avatarLabelWrap,
      avatarLabel,
      s1Dots,
      ...dotCircles,
      dotPill,
      s1Hint,
      ctaBtn,
      touchFinger,
      ...headingChars,
      dropCardBg,
      statsPill,
      dropPrice,
      sneakerWrap,
      sneakerRocker,
      dropTitle,
      arrowBtn,
      ...timerChars,
      labelHours,
      labelMinutes,
      labelSeconds,
    ]);
  }

  function resetScreen1State() {
    gsap.set(screen1, { opacity: 1, y: 0, scale: 1, filter: "blur(0px)" });
    gsap.set([s1Title, s1Subtitle, carouselViewport, avatarLabelWrap, s1Dots, s1Hint], {
      opacity: 1,
      y: 0,
      scale: 1,
    });
    gsap.set(ctaBtn, { opacity: 1, y: 0, scale: 1 });
    gsap.set(carouselTrack, { x: 0 });
    gsap.set(alienSlot, { opacity: 1 });
    gsap.set(otherAvatars, { opacity: 1, scale: 1 });
    avatarLabel.textContent = "Пришелец";
    gsap.set(avatarLabel, { opacity: 1, x: 0, y: 0 });
    setDotsInstant(2);
    gsap.set(touchFinger, { opacity: 0, x: 222, y: 382, scale: 1 });
  }

  function resetState() {
    killRunningTweens();

    const logoStartX = getLogoCenterX();

    // Shared header
    gsap.set(brandLogo, { x: logoStartX, y: 0, opacity: 1 });
    gsap.set(settingsBtn, { opacity: 0, scale: 0.78, x: 10, filter: "blur(0px)" });
    gsap.set(morphAvatar, { opacity: 0, x: 0, y: 0, scale: 1, filter: "blur(0px)" });

    // Screen 1
    resetScreen1State();

    // Screen 2
    gsap.set(screen2, { opacity: 0, scale: 1, filter: "blur(0px)" });
    gsap.set(headingChars, {
      opacity: 0,
      rotationY: 0,
      rotationX: 0,
      y: 0,
      scale: 1,
    });
    gsap.set([dropCardBg, sneakerWrap], { opacity: 0, y: 18, scale: 0.96 });
    gsap.set(sneakerRocker, { rotation: 0, rotationY: 0, y: 0 });
    gsap.set([statsPill, dropPrice, dropTitle], { opacity: 0, y: 10, scale: 1 });
    gsap.set(arrowBtn, { opacity: 0, scale: 0.85, y: 0 });

    // Timer
    slotS1.textContent = "4";
    slotS2.textContent = "8";
    gsap.set(timerChars, {
      opacity: 0,
      rotationY: 0,
      rotationX: 0,
      y: 0,
      scale: 1,
    });
    gsap.set([labelHours, labelMinutes, labelSeconds], { opacity: 0, y: 6 });
  }

  // Smooth, gentle label crossfade helper (never hides label at t=0, kills any prior tween)
  function transitionLabel(nextText, dir) {
    if (avatarLabel.textContent === nextText) return;
    gsap.killTweensOf(avatarLabel);
    gsap.to(avatarLabel, {
      opacity: 0,
      x: dir * 10,
      duration: 0.18,
      ease: "sine.in",
      overwrite: "auto",
      onComplete: () => {
        avatarLabel.textContent = nextText;
        gsap.set(avatarLabel, { opacity: 0, x: -dir * 10 });
        gsap.to(avatarLabel, {
          opacity: 1,
          x: 0,
          duration: 0.26,
          ease: "sine.out",
          overwrite: "auto",
        });
      },
    });
  }

  function swapLabel(tl, position, nextText, dir) {
    tl.call(() => transitionLabel(nextText, dir), null, position);
  }

  // Animate a single second digit change
  function flipDigit(el, nextChar) {
    gsap.to(el, {
      y: -7,
      rotationX: 48,
      opacity: 0.2,
      duration: 0.11,
      ease: "power2.in",
      onComplete: () => {
        el.textContent = nextChar;
        gsap.fromTo(
          el,
          { y: 7, rotationX: -48, opacity: 0.2 },
          { y: 0, rotationX: 0, opacity: 1, duration: 0.18, ease: "back.out(1.6)" }
        );
      },
    });
  }

  function startSneakerRocking() {
    sneakerRockTl = gsap.timeline();
    sneakerRockTl
      .to(sneakerRocker, {
        rotation: -2,
        rotationY: -6,
        y: -5,
        scale: 1.02,
        duration: 0.75,
        ease: "sine.out",
      })
      .to(sneakerRocker, {
        rotation: 2,
        rotationY: 6,
        y: 4,
        scale: 1,
        duration: 1.5,
        ease: "sine.inOut",
        repeat: -1,
        yoyo: true,
      });
  }

  function startLiveCountdown() {
    // 02:35:48 -> 02:35:47 -> 02:35:46 -> 02:35:45 -> 02:35:44
    const secondsList = ["47", "46", "45", "44"];
    secondsList.forEach((secStr, idx) => {
      const call = gsap.delayedCall(idx + 1, () => {
        if (slotS1.textContent !== secStr[0]) {
          flipDigit(slotS1, secStr[0]);
        }
        flipDigit(slotS2, secStr[1]);
      });
      countdownCalls.push(call);
    });

    // Step 6: Loop back to Screen 1 on hitting 44
    const loopCall = gsap.delayedCall(4.35, () => {
      loopBackToScreen1();
    });
    countdownCalls.push(loopCall);
  }

  function loopBackToScreen1() {
    clearCountdown();
    if (resetTl) {
      resetTl.kill();
      resetTl = null;
    }
    if (masterTl) {
      masterTl.kill();
      masterTl = null;
    }

    const logoStartX = getLogoCenterX();

    // Prepare Screen 1 behind Screen 2 for smooth 0.6s crossfade without freezing the sneaker
    resetScreen1State();
    gsap.set(screen1, { opacity: 0, scale: 1.02, filter: "blur(6px)" });
    gsap.set(s1Title, { opacity: 0, y: 10 });
    gsap.set([s1Subtitle, carouselViewport, avatarLabelWrap, s1Dots, ctaBtn, s1Hint], {
      opacity: 0,
      y: 12,
    });
    gsap.set([screen2, settingsBtn, morphAvatar], { scale: 1, filter: "blur(0px)" });

    resetTl = gsap.timeline({
      onComplete: () => {
        resetTl = null;
        runCycle();
      },
    });

    resetTl
      .to(
        [screen2, settingsBtn, morphAvatar],
        {
          opacity: 0,
          scale: 0.96,
          filter: "blur(6px)",
          duration: 0.95,
          ease: "power2.inOut",
        },
        0
      )
      .to(
        brandLogo,
        {
          x: logoStartX,
          duration: 0.95,
          ease: "power2.inOut",
        },
        0
      )
      .to(
        screen1,
        {
          opacity: 1,
          scale: 1,
          filter: "blur(0px)",
          duration: 0.95,
          ease: "power2.inOut",
        },
        0
      )
      .to(
        s1Title,
        {
          opacity: 1,
          y: 0,
          duration: 0.65,
          ease: "power2.out",
        },
        0.2
      )
      .to(
        [s1Subtitle, carouselViewport, avatarLabelWrap, s1Dots, ctaBtn, s1Hint],
        {
          opacity: 1,
          y: 0,
          duration: 0.65,
          stagger: 0.06,
          ease: "power2.out",
        },
        0.28
      );
  }

  function runCycle() {
    resetState();

    const tl = gsap.timeline();
    masterTl = tl;

    // ==================== STEP 0: Gentle Demo Swipes & Button Press ====================
    // Finger appears smoothly near right of center
    tl.to(touchFinger, {
      opacity: 1,
      duration: 0.32,
      ease: "sine.out",
    }, 0.45)
      // Gentle touch down
      .to(touchFinger, {
        scale: 0.86,
        duration: 0.18,
        ease: "sine.out",
      })
      // 1. Soft swipe to Cat (blue circle on right -> track moves left)
      .to(
        touchFinger,
        {
          x: 118,
          duration: 0.68,
          ease: "power2.inOut",
        },
        "swipe1"
      )
      .to(
        carouselTrack,
        {
          x: -AVATAR_STEP,
          duration: 0.68,
          ease: "power2.inOut",
        },
        "swipe1"
      );
    animateDots(tl, "swipe1", 3, 0.68);
    swapLabel(tl, "swipe1+=0.14", "Кот", -1);

    // Lift finger gently & reposition left
    tl.to(touchFinger, {
      scale: 1,
      opacity: 0.6,
      duration: 0.18,
      ease: "sine.out",
    })
      .to(touchFinger, {
        x: 100,
        y: 382,
        duration: 0.26,
        ease: "sine.inOut",
      })
      // Touch down for smooth swipe to Robot (dark grey-blue circle on left -> track moves right)
      .to(touchFinger, {
        scale: 0.86,
        opacity: 1,
        duration: 0.16,
        ease: "sine.out",
      })
      // 2. Smooth swipe left to Robot
      .to(
        touchFinger,
        {
          x: 262,
          duration: 0.78,
          ease: "power2.inOut",
        },
        "swipe2"
      )
      .to(
        carouselTrack,
        {
          x: AVATAR_STEP,
          duration: 0.78,
          ease: "power2.inOut",
        },
        "swipe2"
      );
    animateDots(tl, "swipe2", 1, 0.78);
    swapLabel(tl, "swipe2+=0.18", "Робот", 1);

    // Lift finger & reposition right
    tl.to(touchFinger, {
      scale: 1,
      opacity: 0.6,
      duration: 0.18,
      ease: "sine.out",
    })
      .to(touchFinger, {
        x: 240,
        y: 382,
        duration: 0.26,
        ease: "sine.inOut",
      })
      // Touch down to return to Alien
      .to(touchFinger, {
        scale: 0.86,
        opacity: 1,
        duration: 0.16,
        ease: "sine.out",
      })
      // 3. Calm return to Alien (center)
      .to(
        touchFinger,
        {
          x: 134,
          duration: 0.68,
          ease: "power2.inOut",
        },
        "swipe3"
      )
      .to(
        carouselTrack,
        {
          x: 0,
          duration: 0.68,
          ease: "power2.inOut",
        },
        "swipe3"
      );
    animateDots(tl, "swipe3", 2, 0.68);
    swapLabel(tl, "swipe3+=0.14", "Пришелец", -1);

    // 4. Pause briefly on Alien, then move finger down to "Смотреть новинки"
    tl.to(touchFinger, {
      scale: 1,
      opacity: 0.85,
      duration: 0.18,
      ease: "sine.out",
    })
      .to(
        touchFinger,
        {
          x: 172,
          y: 720.6,
          duration: 0.52,
          ease: "power2.inOut",
        },
        "+=0.14"
      )
      // Press button
      .to(
        touchFinger,
        {
          scale: 0.78,
          opacity: 1,
          duration: 0.12,
          ease: "power2.in",
        },
        "btnPress"
      )
      .to(
        ctaBtn,
        {
          scale: 0.96,
          duration: 0.12,
          ease: "power2.in",
        },
        "btnPress"
      )
      // Release & finger disappears immediately
      .to(
        ctaBtn,
        {
          scale: 1,
          duration: 0.16,
          ease: "back.out(2)",
        },
        "btnRelease"
      )
      .to(
        touchFinger,
        {
          opacity: 0,
          scale: 0.4,
          duration: 0.12,
          ease: "power2.in",
        },
        "btnRelease"
      );

    // ==================== STEP 1: Transition to Rare Drop Header & Avatar ====================
    tl.addLabel("step1", "btnRelease+=0.06")
      // Swap carousel Alien slot with morphAvatar seamlessly
      .set(morphAvatar, { opacity: 1 }, "step1")
      .set(alienSlot, { opacity: 0 }, "step1")
      // Fade/slide out Screen 1 UI
      .to(
        [s1Title, s1Subtitle, avatarLabelWrap, s1Dots, s1Hint, ctaBtn],
        {
          opacity: 0,
          y: -12,
          duration: 0.34,
          ease: "power2.in",
          stagger: 0.02,
        },
        "step1"
      )
      .to(
        otherAvatars,
        {
          opacity: 0,
          scale: 0.85,
          duration: 0.3,
          ease: "power2.in",
        },
        "step1"
      )
      // Morph Alien to top-right corner (286.5, 57.74, size 52.01)
      .to(
        morphAvatar,
        {
          x: 140.3,
          y: -294.28,
          scale: 52.01 / 168.622,
          duration: 0.62,
          ease: "power3.inOut",
        },
        "step1+=0.04"
      )
      // Slide sneakers.love logo left to Screen 2 position
      .to(
        brandLogo,
        {
          x: 0,
          duration: 0.58,
          ease: "power3.inOut",
        },
        "step1+=0.06"
      )
      // Reveal settings hexagon icon to the left of avatar
      .to(
        settingsBtn,
        {
          opacity: 1,
          scale: 1,
          x: 0,
          duration: 0.42,
          ease: "back.out(1.6)",
        },
        "step1+=0.28"
      )
      // Enable Screen 2 container (children still hidden)
      .set(screen2, { opacity: 1 }, "step1+=0.22");

    // ==================== STEP 2: Heading "ЛОВИ РЕДКИЙ ДРОП" 3D Wave ====================
    tl.addLabel("step2", "step1+=0.34");
    headingChars.forEach((ch, idx) => {
      const randRotY = (idx % 2 === 0 ? 1 : -1) * (58 + Math.random() * 34);
      const randRotX = (Math.random() - 0.5) * 48;
      const randDelay = idx * 0.022 + Math.random() * 0.085;

      tl.fromTo(
        ch,
        {
          opacity: 0,
          rotationY: randRotY,
          rotationX: randRotX,
          y: 12,
          scale: 0.86,
        },
        {
          opacity: 1,
          rotationY: 0,
          rotationX: 0,
          y: 0,
          scale: 1,
          duration: 0.48,
          ease: "back.out(1.85)",
        },
        `step2+=${randDelay.toFixed(3)}`
      );
    });

    // ==================== STEP 3: Orange Card & Inner Elements (Strict Order) ====================
    tl.addLabel("step3", "step2+=0.42")
      .call(
        () => {
          startSneakerRocking();
        },
        null,
        "step3"
      )
      // 1. Orange gradient card & sneaker
      .to(
        dropCardBg,
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 0.44,
          ease: "power2.out",
        },
        "step3"
      )
      .to(
        sneakerWrap,
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 0.48,
          ease: "power2.out",
        },
        "step3"
      )
      // 2. Top elements: stats pill & price
      .to(
        [statsPill, dropPrice],
        {
          opacity: 1,
          y: 0,
          duration: 0.34,
          ease: "power2.out",
          stagger: 0.06,
        },
        "step3+=0.34"
      )
      // 3. Bottom elements: title & arrow button
      .to(
        dropTitle,
        {
          opacity: 1,
          y: 0,
          duration: 0.34,
          ease: "power2.out",
        },
        "step3+=0.54"
      )
      .to(
        arrowBtn,
        {
          opacity: 1,
          scale: 1,
          duration: 0.36,
          ease: "back.out(1.45)",
        },
        "step3+=0.58"
      );

    // ==================== STEP 4: Timer 02:35:48 3D Wave + Labels After ====================
    tl.addLabel("step4", "step3+=0.58");
    let maxTimerEnd = 0;
    timerChars.forEach((ch, idx) => {
      const randRotY = (idx % 2 === 0 ? -1 : 1) * (55 + Math.random() * 35);
      const randRotX = (Math.random() - 0.5) * 44;
      const randDelay = idx * 0.032 + Math.random() * 0.075;
      const dur = 0.46;
      maxTimerEnd = Math.max(maxTimerEnd, randDelay + dur);

      tl.fromTo(
        ch,
        {
          opacity: 0,
          rotationY: randRotY,
          rotationX: randRotX,
          y: 12,
          scale: 0.86,
        },
        {
          opacity: 1,
          rotationY: 0,
          rotationX: 0,
          y: 0,
          scale: 1,
          duration: dur,
          ease: "back.out(1.8)",
        },
        `step4+=${randDelay.toFixed(3)}`
      );
    });

    // Only AFTER all digits 02:35:48 have completely appeared:
    const labelsStart = `step4+=${(maxTimerEnd + 0.04).toFixed(3)}`;
    tl.to(
      labelHours,
      { opacity: 1, y: 0, duration: 0.28, ease: "power2.out" },
      labelsStart
    )
      .to(
        labelMinutes,
        { opacity: 1, y: 0, duration: 0.28, ease: "power2.out" },
        `${labelsStart}+=0.11`
      )
      .to(
        labelSeconds,
        { opacity: 1, y: 0, duration: 0.28, ease: "power2.out" },
        `${labelsStart}+=0.22`
      )
      // ==================== STEP 5: Live Countdown ====================
      .call(() => {
        startLiveCountdown();
      });
  }

  // Wait for fonts so logo width & Furore metrics are exact before first cycle
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(runCycle);
  } else {
    window.addEventListener("load", runCycle);
  }
})();
