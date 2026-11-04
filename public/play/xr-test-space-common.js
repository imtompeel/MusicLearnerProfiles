/** Shared helpers for Wilson Stuart XR test spaces (Three.js, Babylon.js, A-Frame). */
(function (global) {
  function paintGrid() {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#16356e';
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 2;
    const cells = 10;
    const step = 512 / cells;
    for (let i = 0; i <= cells; i += 1) {
      const p = i * step;
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, 512);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, p);
      ctx.lineTo(512, p);
      ctx.stroke();
    }
    ctx.strokeStyle = '#f4d35e';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(256, 0);
    ctx.lineTo(256, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, 256);
    ctx.lineTo(512, 256);
    ctx.stroke();
    return canvas;
  }

  function checkRow(label, ok) {
    const item = document.createElement('li');
    const name = document.createElement('span');
    const value = document.createElement('span');
    name.textContent = label;
    value.textContent = ok ? 'Yes' : 'No';
    value.className = ok ? 'yes' : 'no';
    item.append(name, value);
    return item;
  }

  let audioCtx = null;

  function getAudioContext() {
    if (!audioCtx) audioCtx = new AudioContext();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  }

  /**
   * @param {AudioContext} ctx
   * @param {{ x: number, y: number, z: number, fx: number, fy: number, fz: number, ux: number, uy: number, uz: number }} pose
   */
  function setListenerPose(ctx, pose) {
    const listener = ctx.listener;
    const now = ctx.currentTime;
    if (listener.positionX) {
      listener.positionX.setValueAtTime(pose.x, now);
      listener.positionY.setValueAtTime(pose.y, now);
      listener.positionZ.setValueAtTime(pose.z, now);
      listener.forwardX.setValueAtTime(pose.fx, now);
      listener.forwardY.setValueAtTime(pose.fy, now);
      listener.forwardZ.setValueAtTime(pose.fz, now);
      listener.upX.setValueAtTime(pose.ux, now);
      listener.upY.setValueAtTime(pose.uy, now);
      listener.upZ.setValueAtTime(pose.uz, now);
    } else {
      listener.setPosition(pose.x, pose.y, pose.z);
      listener.setOrientation(pose.fx, pose.fy, pose.fz, pose.ux, pose.uy, pose.uz);
    }
  }

  function playToneAt(worldPos, frequency, displayName, listenerPose, onPlayed) {
    const ctx = getAudioContext();
    if (listenerPose) setListenerPose(ctx, listenerPose);

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const panner = ctx.createPanner();
    panner.panningModel = 'HRTF';
    panner.distanceModel = 'inverse';
    panner.refDistance = 0.8;
    panner.rolloffFactor = 1.2;
    if (panner.positionX) {
      panner.positionX.setValueAtTime(worldPos.x, ctx.currentTime);
      panner.positionY.setValueAtTime(worldPos.y, ctx.currentTime);
      panner.positionZ.setValueAtTime(worldPos.z, ctx.currentTime);
    } else {
      panner.setPosition(worldPos.x, worldPos.y, worldPos.z);
    }

    osc.type = 'sine';
    osc.frequency.value = frequency;
    const now = ctx.currentTime;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.22, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.7);
    osc.connect(gain);
    gain.connect(panner);
    panner.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.75);
    if (onPlayed) onPlayed(displayName);
  }

  function probeWebXR(checksEl, noteEl, syncButtons) {
    const secure = global.isSecureContext;
    checksEl.replaceChildren(checkRow('Secure page', secure), checkRow('WebXR', !!navigator.xr));

    if (!navigator.xr) {
      if (noteEl) {
        noteEl.textContent = secure
          ? 'This browser has no WebXR. You can still walk the room on screen.'
          : 'Open this page on https or localhost before trying a headset.';
      }
      return Promise.resolve({ vr: false, ar: false, secure });
    }

    return Promise.all([
      navigator.xr.isSessionSupported('immersive-vr').catch(() => false),
      navigator.xr.isSessionSupported('immersive-ar').catch(() => false)
    ]).then(([vr, ar]) => {
      checksEl.replaceChildren(
        checkRow('Secure page', secure),
        checkRow('WebXR', true),
        checkRow('Immersive VR', vr),
        checkRow('Immersive AR', ar)
      );
      if (noteEl && !secure) {
        noteEl.textContent = 'This page is not a secure context. Headsets only start WebXR on https or localhost.';
      }
      if (syncButtons) syncButtons({ vr, ar, secure });
      return { vr, ar, secure };
    });
  }

  const ORBS = [
    { name: 'C4', note: 261.63, color: 0xee2a35, position: [-1.55, 1.15, 1.15] },
    { name: 'E4', note: 329.63, color: 0xf4d35e, position: [-0.7, 1.28, 0.15] },
    { name: 'G4', note: 392, color: 0x4aa3ff, position: [0.7, 1.28, 0.15] },
    { name: 'C5', note: 523.25, color: 0xffffff, position: [1.55, 1.15, 1.15] }
  ];

  global.XRTestSpaceCommon = {
    paintGrid,
    checkRow,
    getAudioContext,
    setListenerPose,
    playToneAt,
    probeWebXR,
    ORBS
  };
})(window);
