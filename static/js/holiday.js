/* Holiday theme: New Year countdown, ribbon close, and a light canvas snowfall.
   Only loaded while the dashboard's Holiday Theme is live (see partials/holiday.html). */
(function () {
    'use strict';

    var store = {
        get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
        set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } }
    };
    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* ---------- Ribbon close (remembered for this season) ---------- */
    function initRibbon() {
        var ribbon = document.querySelector('[data-holiday-ribbon]');
        if (!ribbon) return;
        var close = ribbon.querySelector('[data-ribbon-close]');
        if (close) close.addEventListener('click', function () {
            ribbon.hidden = true;
            store.set('hs-ribbon-closed', ribbon.getAttribute('data-year'));
        });
    }

    /* ---------- Countdown to 1 January (Nairobi midnight) ---------- */
    function initCountdown() {
        var box = document.querySelector('[data-countdown]');
        if (!box) return;
        var text = box.querySelector('[data-countdown-text]');
        var target = Date.parse(box.getAttribute('data-countdown'));
        var year = new Date(target + 3 * 3600 * 1000).getUTCFullYear();
        if (isNaN(target)) return;

        function pad(n) { return (n < 10 ? '0' : '') + n; }
        function unit(n, label) { return '<b>' + n + '</b>' + label; }
        var timer;

        function render() {
            var left = Math.floor((target - Date.now()) / 1000);
            if (left <= 0) {
                box.classList.add('is-new-year');
                text.innerHTML = '🎆 Happy New Year ' + year + '!';
                clearInterval(timer);
                return;
            }
            var d = Math.floor(left / 86400), h = Math.floor(left % 86400 / 3600),
                m = Math.floor(left % 3600 / 60), s = left % 60;
            text.innerHTML = (d ? unit(d, 'd ') : '') + unit(pad(h), 'h ') + unit(pad(m), 'm ') +
                unit(pad(s), 's') + ' <span class="holiday-ribbon__to">to ' + year + '</span>';
        }
        render();
        timer = setInterval(render, 1000);
    }

    /* ---------- Snowfall ----------
       One fixed canvas, few flakes (fewer on phones), paused when the tab is hidden.
       Off by default for visitors who ask for reduced motion; the ribbon button toggles it. */
    function initSnow() {
        var canvas = document.querySelector('[data-snowfall]');
        if (!canvas || !canvas.getContext) return;
        var ctx = canvas.getContext('2d');
        var toggle = document.querySelector('[data-snow-toggle]');
        var flakes = [], w = 0, h = 0, dpr = 1, raf = 0, last = 0, running = false;

        function size() {
            dpr = Math.min(window.devicePixelRatio || 1, 2);
            w = window.innerWidth; h = window.innerHeight;
            canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            var want = Math.round(Math.min(70, Math.max(18, w * h / 22000)));
            while (flakes.length < want) flakes.push(flake(true));
            flakes.length = want;
        }
        function flake(anywhere) {
            var r = 1.2 + Math.random() * 2.6;
            return {
                x: Math.random() * w, y: anywhere ? Math.random() * h : -10,
                r: r, vy: 18 + r * 9 + Math.random() * 12,   // px per second, big flakes fall faster
                sway: 8 + Math.random() * 18, phase: Math.random() * Math.PI * 2,
                spin: .4 + Math.random() * .8, a: .55 + Math.random() * .4
            };
        }
        function frame(t) {
            var dt = Math.min((t - (last || t)) / 1000, .05); last = t;
            ctx.clearRect(0, 0, w, h);
            for (var i = 0; i < flakes.length; i++) {
                var f = flakes[i];
                f.y += f.vy * dt; f.phase += f.spin * dt;
                var x = f.x + Math.sin(f.phase) * f.sway;
                if (f.y - f.r > h) { flakes[i] = flake(false); continue; }
                // Soft blue rim so flakes stay visible on the white sections too
                ctx.globalAlpha = f.a * .45; ctx.fillStyle = '#8fa6cf';
                ctx.beginPath(); ctx.arc(x, f.y, f.r + 1, 0, 6.2832); ctx.fill();
                ctx.globalAlpha = f.a; ctx.fillStyle = '#fff';
                ctx.beginPath(); ctx.arc(x, f.y, f.r, 0, 6.2832); ctx.fill();
            }
            raf = requestAnimationFrame(frame);
        }
        function start() {
            if (running) return;
            running = true; canvas.hidden = false; size(); last = 0;
            raf = requestAnimationFrame(frame);
        }
        function stop() {
            running = false; cancelAnimationFrame(raf);
            ctx.clearRect(0, 0, w, h); canvas.hidden = true;
        }
        function wanted() {
            var pref = store.get('hs-snow');
            return pref ? pref === 'on' : !reduceMotion;
        }
        function sync() {
            var on = wanted();
            if (toggle) toggle.setAttribute('aria-pressed', on ? 'true' : 'false');
            if (on && !document.hidden) start(); else stop();
        }

        if (toggle) toggle.addEventListener('click', function () {
            store.set('hs-snow', wanted() ? 'off' : 'on');
            sync();
        });
        document.addEventListener('visibilitychange', function () {
            if (!wanted()) return;
            if (document.hidden) { running = false; cancelAnimationFrame(raf); } else start();
        });
        var resizeTimer;
        window.addEventListener('resize', function () {
            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(function () { if (running) size(); }, 150);
        }, { passive: true });
        sync();
    }

    function init() { initRibbon(); initCountdown(); initSnow(); }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})();
