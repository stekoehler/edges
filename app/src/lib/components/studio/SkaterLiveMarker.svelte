<script lang="ts">
  import { onMount } from 'svelte'
  import {
    SKATER_PIN_DEFAULT_SIZE_PX,
    SKATER_PIN_INITIAL_CENTER,
    SKATER_PIN_PATH,
    SKATER_PIN_TIP,
    SKATER_PIN_VIEW_SIZE,
  } from '../../studio/skaterMarker'
  import {
    SKATER_MARKER_IDENTITY_MOTION,
    skaterMarkerMotionTransform,
  } from '../../studio/skaterMarkerMotion'
  import { prefersReducedSurfaceMotion } from '../../studio/surfaceHandoff'
  import type { SkaterPlaybackAccent } from '../../studio/skaterTrajectory'

  interface Props {
    x: number
    y: number
    initial: string
    accent: SkaterPlaybackAccent
    phase: number
    segmentDurationSec: number
    /** Pixel height of the pin on the rink. */
    size?: number
  }

  let {
    x,
    y,
    initial,
    accent,
    phase,
    segmentDurationSec,
    size = SKATER_PIN_DEFAULT_SIZE_PX,
  }: Props = $props()

  const scale = $derived(size / SKATER_PIN_VIEW_SIZE)

  let reducedMotion = $state(false)

  onMount(() => {
    reducedMotion = prefersReducedSurfaceMotion()
    if (typeof window === 'undefined' || !window.matchMedia) return
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = () => {
      reducedMotion = mq.matches
    }
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  })

  const motion = $derived(
    reducedMotion
      ? SKATER_MARKER_IDENTITY_MOTION
      : skaterMarkerMotionTransform(accent, phase, segmentDurationSec),
  )

  const tip = SKATER_PIN_TIP
  const initialCenter = SKATER_PIN_INITIAL_CENTER
</script>

<g class="skater-live" pointer-events="none" transform="translate({x} {y})">
  <g transform="scale({scale}) translate({-tip.x} {-tip.y})">
    <g transform="translate(0 {motion.translateY})">
      <g
        transform="translate({tip.x} {tip.y}) scale({motion.scale}) translate({-tip.x} {-tip.y})"
      >
        <path class="skater-pin" d={SKATER_PIN_PATH} />
        <text
          class="skater-initial"
          x={initialCenter.x}
          y={initialCenter.y}
          text-anchor="middle"
          dominant-baseline="central"
          font-size="8"
          transform="rotate({motion.initialRotateDeg} {initialCenter.x} {initialCenter.y})"
        >{initial}</text>
      </g>
    </g>
  </g>
</g>

<style>
  .skater-pin {
    fill: var(--success);
    stroke: var(--border-success);
    stroke-width: 0.75;
    paint-order: stroke fill;
  }
  .skater-initial {
    fill: var(--ice);
    font-family: 'Nunito Sans', system-ui, sans-serif;
    font-weight: 700;
    letter-spacing: -0.3px;
    pointer-events: none;
    user-select: none;
  }
</style>
