import { ISLAND_RADIUS } from '../config/defaultData.js';
import { playSfx } from '../audio/sfx.js';

export function createPhysics({ island, car, onStarCollected, onStrike }) {
    const { ramps, staticColliders, props, stars, zones } = island;

    const state = {
        x: 0,
        y: 0,
        z: 1.5,
        yaw: 0, // 0 faces -Z (toward VINAY blocks & Contact Lighthouse)
        speed: 0,
        steer: 0,
        vy: 0,
        grounded: true,
        groundY: 0,
        isBoosting: false,
        isBraking: false,
        accelImpulse: 0,
        onRamp: false,
        activeZoneId: null,
        strikeAnnounced: false,
        starsCollected: 0
    };

    function resetCar() {
        state.x = 0;
        state.y = 0.6;
        state.z = 1.5;
        state.yaw = 0;
        state.speed = 0;
        state.steer = 0;
        state.vy = 0;
        state.grounded = false;
        state.onRamp = false;
        playSfx('ui');
    }

    function resetProps() {
        props.forEach(p => {
            p.x = p.home.x;
            p.y = p.home.y;
            p.z = p.home.z;
            p.vx = 0; p.vy = 0; p.vz = 0;
            p.rx = p.home.rx; p.ry = p.home.ry; p.rz = p.home.rz;
            p.vrx = 0; p.vrz = 0;
            p.knocked = false;
            p.mesh.position.set(p.x, p.y, p.z);
            p.mesh.rotation.set(p.rx, p.ry, p.rz);
        });
        state.strikeAnnounced = false;
        playSfx('ui');
    }

    function sampleRamp(x, z) {
        let bestH = 0;
        let hitRamp = null;
        for (let i = 0; i < ramps.length; i++) {
            const r = ramps[i];
            const dx = x - r.x;
            const dz = z - r.z;
            const cos = Math.cos(r.yaw);
            const sin = Math.sin(r.yaw);
            const lx = dx * cos - dz * sin;
            const lz = dx * sin + dz * cos;
            if (Math.abs(lx) <= r.w / 2 + 0.5 && Math.abs(lz) <= r.l / 2 + 0.35) {
                const t = Math.max(0, Math.min(1, (r.l / 2 - lz) / r.l));
                const h = t * r.maxH;
                if (h >= bestH) {
                    bestH = h;
                    hitRamp = r;
                }
            }
        }
        return { height: bestH, ramp: hitRamp };
    }

    function step({ dt, throttle, steerInput, boost, jumpPressed, now }) {
        const prevOnRamp = state.onRamp;
        const prevGroundY = state.groundY;

        // Arcade acceleration, reverse & boost
        const maxSpeed = boost ? 27 : 18.5;
        const maxRev = -9.5;
        const accel = boost ? 32 : 21;
        state.isBoosting = Boolean(boost && throttle > 0.1 && state.speed > 2);
        state.isBraking = Boolean((throttle < -0.1 && state.speed > 1.2) || (throttle > 0.1 && state.speed < -1.2));

        let accelDelta = 0;
        if (Math.abs(throttle) > 0.05) {
            accelDelta = throttle * accel;
            state.speed += accelDelta * dt;
        } else {
            // Smooth rolling drag
            state.speed *= Math.pow(0.16, dt);
            if (Math.abs(state.speed) < 0.06) state.speed = 0;
        }
        state.speed = Math.max(maxRev, Math.min(maxSpeed, state.speed));
        state.accelImpulse = Math.max(-1, Math.min(1, accelDelta / 22));

        // Steering smooth return + natural reverse flip
        state.steer += (steerInput - state.steer) * Math.min(1, dt * 11);
        const turnFactor = Math.min(1, Math.abs(state.speed) / 6.5);
        const dirSign = state.speed >= -0.05 ? 1 : -1;
        state.yaw += state.steer * turnFactor * dirSign * 2.55 * dt;

        // Forward movement (-Z in local car space)
        const fx = -Math.sin(state.yaw);
        const fz = -Math.cos(state.yaw);
        state.x += fx * state.speed * dt;
        state.z += fz * state.speed * dt;

        // Soft bouncy island edge wall
        const distFromCenter = Math.hypot(state.x, state.z);
        const maxR = ISLAND_RADIUS - 3.2;
        if (distFromCenter > maxR) {
            const nx = state.x / distFromCenter;
            const nz = state.z / distFromCenter;
            state.x = nx * maxR;
            state.z = nz * maxR;
            state.speed *= -0.35;
            playSfx('knock');
        }

        // Static building / tree colliders
        const carR = 1.65;
        for (let i = 0; i < staticColliders.length; i++) {
            const c = staticColliders[i];
            const dx = state.x - c.x;
            const dz = state.z - c.z;
            const d = Math.hypot(dx, dz) || 0.001;
            const minD = c.r + carR;
            if (d < minD) {
                const nx = dx / d;
                const nz = dz / d;
                state.x = c.x + nx * minD;
                state.z = c.z + nz * minD;
                state.speed *= -0.25;
                playSfx('knock');
            }
        }

        // Ramp height & jump launch
        const rampHit = sampleRamp(state.x, state.z);
        state.groundY = rampHit.height;
        state.onRamp = Boolean(rampHit.ramp);

        if (prevOnRamp && !state.onRamp && prevGroundY > 1.1 && state.grounded) {
            state.vy = Math.max(4.5, Math.abs(state.speed) * 0.42);
            state.grounded = false;
            playSfx('jump');
        }

        if (jumpPressed && state.grounded) {
            state.vy = 9.8;
            state.grounded = false;
            playSfx('jump');
        }

        if (!state.grounded || state.y > state.groundY + 0.08) {
            state.vy -= 24 * dt;
            state.y += state.vy * dt;
            if (state.y <= state.groundY) {
                state.y = state.groundY;
                state.vy = 0;
                state.grounded = true;
            }
        } else {
            state.y = state.groundY;
            state.grounded = true;
        }

        // Sync car mesh
        car.root.position.set(state.x, state.y, state.z);
        car.root.rotation.y = state.yaw;
        car.updateVisuals({
            speed: state.speed,
            steer: state.steer,
            isBraking: state.isBraking,
            isBoosting: state.isBoosting,
            groundY: state.groundY,
            carY: state.y,
            dt,
            now,
            accelImpulse: state.accelImpulse
        });

        // Knockable props collision (car -> prop)
        const carVx = fx * state.speed;
        const carVz = fz * state.speed;
        let pinsKnocked = 0;

        for (let i = 0; i < props.length; i++) {
            const p = props[i];
            const dx = p.x - state.x;
            const dz = p.z - state.z;
            const d = Math.hypot(dx, dz) || 0.001;
            const minD = p.r + carR;
            const dyOk = Math.abs((p.y) - (state.y + 0.9)) < (p.h * 0.65 + 1.1);

            if (d < minD && dyOk) {
                const nx = dx / d;
                const nz = dz / d;
                const push = Math.max(7.5, Math.abs(state.speed) * (p.kind === 'ball' ? 1.5 : 1.15));
                p.vx = nx * push + carVx * 0.35;
                p.vz = nz * push + carVz * 0.35;
                p.vy = p.kind === 'ball' ? 6.5 : 4.2 + Math.random() * 2.5;
                p.vrx = (Math.random() - 0.5) * 9;
                p.vrz = (Math.random() - 0.5) * 9;
                p.x = state.x + nx * (minD + 0.05);
                p.z = state.z + nz * (minD + 0.05);
                p.knocked = true;
                playSfx('knock');
            }

            // Integrate prop motion
            const moving = Math.abs(p.vx) > 0.04 || Math.abs(p.vz) > 0.04 || p.y > p.home.y + 0.02 || Math.abs(p.vy) > 0.04;
            if (moving) {
                p.vy -= 20 * dt;
                p.x += p.vx * dt;
                p.y += p.vy * dt;
                p.z += p.vz * dt;
                p.rx += p.vrx * dt;
                p.rz += p.vrz * dt;

                const restY = p.kind === 'pin' && p.knocked ? 0.34 : p.home.y;
                if (p.y < restY) {
                    p.y = restY;
                    p.vy = Math.abs(p.vy) > 1.8 ? -p.vy * (p.kind === 'ball' ? 0.68 : 0.32) : 0;
                    p.vx *= 0.82;
                    p.vz *= 0.82;
                    p.vrx *= 0.78;
                    p.vrz *= 0.78;
                    if (p.kind === 'pin' && p.knocked) {
                        p.rx += (Math.PI / 2 - p.rx) * Math.min(1, dt * 8);
                    }
                } else {
                    p.vx *= Math.pow(0.5, dt);
                    p.vz *= Math.pow(0.5, dt);
                }

                // Keep props inside island
                const pd = Math.hypot(p.x, p.z);
                if (pd > ISLAND_RADIUS - 2) {
                    const pnx = p.x / pd;
                    const pnz = p.z / pd;
                    p.x = pnx * (ISLAND_RADIUS - 2);
                    p.z = pnz * (ISLAND_RADIUS - 2);
                    p.vx *= -0.5;
                    p.vz *= -0.5;
                }

                p.mesh.position.set(p.x, p.y, p.z);
                p.mesh.rotation.set(p.rx, p.ry, p.rz);
            }

            if (p.isPin && p.knocked) pinsKnocked++;
        }

        // Prop-to-prop domino scattering (pins, bricks, ball!)
        for (let i = 0; i < props.length; i++) {
            const a = props[i];
            if (Math.hypot(a.vx, a.vz) < 0.8) continue;
            for (let j = i + 1; j < props.length; j++) {
                const b = props[j];
                const dx = b.x - a.x;
                const dz = b.z - a.z;
                const d = Math.hypot(dx, dz) || 0.001;
                const minD = a.r + b.r;
                if (d < minD && Math.abs(a.y - b.y) < 1.6) {
                    const nx = dx / d;
                    const nz = dz / d;
                    const transfer = Math.hypot(a.vx, a.vz) * 0.65;
                    b.vx += nx * transfer;
                    b.vz += nz * transfer;
                    b.vy = Math.max(b.vy, 2.4);
                    b.vrx += (Math.random() - 0.5) * 7;
                    b.vrz += (Math.random() - 0.5) * 7;
                    b.knocked = true;
                    a.vx -= nx * transfer * 0.35;
                    a.vz -= nz * transfer * 0.35;
                    playSfx('knock');
                }
            }
        }

        if (pinsKnocked >= 10 && !state.strikeAnnounced) {
            state.strikeAnnounced = true;
            playSfx('strike');
            if (onStrike) onStrike();
        }

        // Collectible stars
        for (let i = 0; i < stars.length; i++) {
            const st = stars[i];
            if (st.collected) continue;
            const d = Math.hypot(st.x - state.x, st.z - state.z);
            const dy = Math.abs(st.y - (state.y + 1.1));
            if (d < 2.6 && dy < 2.8) {
                st.collected = true;
                st.mesh.visible = false;
                state.starsCollected++;
                playSfx('star');
                if (onStarCollected) onStarCollected(state.starsCollected, stars.length);
            }
        }

        // Active zone trigger pad
        let foundZone = null;
        for (let i = 0; i < zones.length; i++) {
            const z = zones[i];
            if (Math.hypot(state.x - z.padX, state.z - z.padZ) < 4.5) {
                foundZone = z;
                break;
            }
        }
        state.activeZoneId = foundZone ? foundZone.id : null;
        return foundZone;
    }

    return { state, resetCar, resetProps, step };
}
