import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'

type SpaceJourneyOptions = {
  onProgress: (progress: number) => void
}

export function mountSpaceJourney(page: HTMLElement, { onProgress }: SpaceJourneyOptions) {
  gsap.registerPlugin(ScrollTrigger)
  const motion = gsap.matchMedia()

  motion.add('(prefers-reduced-motion: reduce)', () => {
    onProgress(0)
  })

  motion.add({
    desktop: '(min-width: 761px) and (prefers-reduced-motion: no-preference)',
    mobile: '(max-width: 760px) and (prefers-reduced-motion: no-preference)'
  }, context => {
    const mobile = Boolean(context.conditions?.mobile)
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches
    const reach = mobile ? .46 : 1
    const lenis = new Lenis({
      duration: mobile ? .95 : 1.12,
      smoothWheel: true,
      wheelMultiplier: .88,
      touchMultiplier: 1,
      anchors: true
    })
    lenis.on('scroll', ScrollTrigger.update)
    let frame = 0
    const raf = (time: number) => {
      lenis.raf(time)
      frame = requestAnimationFrame(raf)
    }
    frame = requestAnimationFrame(raf)

    const width = (amount: number) => () => window.innerWidth * amount * reach
    const height = (amount: number) => () => window.innerHeight * amount * reach
    let activeCard: HTMLElement | null = null
    const resetCard = () => {
      if (!activeCard) return
      gsap.to(activeCard, { rotateX: 0, rotateY: 0, duration: .45, ease: 'power2.out', overwrite: 'auto' })
      activeCard = null
    }
    const tiltCard = (event: PointerEvent) => {
      const target = event.target
      const card = target instanceof Element
        ? target.closest<HTMLElement>('.experience-row, .process-step, .timeline-milestone, .experience-object, .organizer-primary')
        : null
      if (!card) {
        resetCard()
        return
      }
      if (activeCard && activeCard !== card) resetCard()
      activeCard = card
      const bounds = card.getBoundingClientRect()
      if (!bounds.width || !bounds.height) return
      const x = (event.clientX - bounds.left) / bounds.width - .5
      const y = (event.clientY - bounds.top) / bounds.height - .5
      gsap.to(card, {
        rotateX: -y * 5,
        rotateY: x * 7,
        transformPerspective: 900,
        duration: .35,
        ease: 'power2.out',
        overwrite: 'auto'
      })
    }
    if (finePointer && !mobile) page.addEventListener('pointermove', tiltCard, { passive: true })

    const journeyContext = gsap.context(() => {
      gsap.from('.hero-overline', { y: 16, autoAlpha: 0, duration: .7, delay: .1, ease: 'power3.out' })
      gsap.from('.moon-emergence-title strong', {
        yPercent: 110,
        autoAlpha: 0,
        duration: .95,
        stagger: .12,
        delay: .16,
        ease: 'power4.out'
      })
      gsap.from('.hero-intro, .hero-actions, .event-meta', {
        y: 24,
        autoAlpha: 0,
        duration: .75,
        stagger: .12,
        delay: .48,
        ease: 'power3.out'
      })
      gsap.fromTo('.moon-scene', { autoAlpha: 0 }, { autoAlpha: 1, duration: 1.1, delay: .2, ease: 'power2.out' })
      gsap.set('.moon-journey', { xPercent: -50, yPercent: -50, x: 0, y: 0, scale: 1, rotation: 0, transformOrigin: '50% 50%' })
      gsap.set('.moon-emergence-title', { xPercent: -50, y: 0, autoAlpha: 1 })

      const progressFill = page.querySelector<HTMLElement>('.scroll-progress-fill')
      if (progressFill) gsap.set(progressFill, { scaleX: 0, transformOrigin: 'left center' })

      const journey = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: page,
          start: 'top top',
          end: 'bottom bottom',
          scrub: mobile ? .45 : .7,
          invalidateOnRefresh: true
        }
      })

      const heroTransition = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: '.hero-section',
          start: 'top top',
          end: 'bottom top',
          scrub: mobile ? .35 : .55,
          invalidateOnRefresh: true
        }
      })

      heroTransition
        .to('.moon-journey', { x: width(.055), y: height(-.01), scale: mobile ? .96 : .98, duration: .25 }, 0)
        .to('.moon-emergence-title', { y: height(.2), duration: .3 }, 0)
        .to('.moon-journey', { x: width(.12), y: height(-.06), scale: mobile ? .7 : .68, duration: .3 }, .25)
        .to('.moon-emergence-title', { autoAlpha: 0, duration: .12 }, .52)
        .to('.moon-journey', { x: width(.16), y: height(-.13), scale: mobile ? .42 : .38, duration: .25 }, .55)
        .to('.moon-journey', { x: width(.18), y: height(-.2), scale: mobile ? .3 : .22, autoAlpha: .38, duration: .2 }, .8)

      journey
        .to('.moon-glow', { autoAlpha: mobile ? .45 : .7, duration: .35 }, .2)
        .to('.moon-glow', { autoAlpha: .4, duration: .28 }, .7)
        .to('.hero-copy', { y: 64, autoAlpha: 0, duration: .18 }, .03)
        .to('.hero-topline, .hero-bottomline', { y: 28, autoAlpha: 0, duration: .14 }, 0)
        .to('.hero-atmosphere', { y: height(-.16), autoAlpha: 0, duration: .22 }, .04)
        .to('.galaxy-one', { x: width(.02), y: height(-.06), duration: 1 }, 0)
        .to('.galaxy-two', { x: width(-.015), y: height(-.04), duration: 1 }, 0)
        .to('.star-depth-far', { x: 22, y: height(-.12), duration: 1 }, 0)
        .to('.star-depth-mid', { x: -28, y: height(-.28), duration: 1 }, 0)
        .to('.star-depth-near', { x: 40, y: height(-.48), duration: 1 }, 0)
        .to('.constellation', { x: -36, y: height(-.14), autoAlpha: .45, duration: 1 }, 0)
        .to('.sky-nebula-one', { x: 30, y: height(-.08), scale: 1.12, autoAlpha: .28, duration: 1 }, 0)
        .to('.sky-nebula-two', { x: -20, y: height(-.05), scale: 1.08, autoAlpha: .2, duration: 1 }, 0)
        .to('.space-veil', { autoAlpha: 1, duration: .72 }, .12)
        .to('.space-orbit', { rotation: mobile ? 8 : 18, autoAlpha: .62, duration: .55 }, .08)
        .to('.space-planet-one', { x: width(.05), y: height(-.32), rotation: 28, duration: 1 }, 0)
        .to('.space-planet-two', { x: width(-.04), y: height(-.22), rotation: -18, duration: 1 }, 0)
        .to('.space-planet-three', { x: width(.03), y: height(-.26), rotation: 16, duration: 1 }, 0)
        .to('.space-particle-fg', { y: height(-.62), duration: 1 }, 0)
        .to('.journey-circuit', { autoAlpha: mobile ? .28 : .72, duration: .16 }, .46)
        .to('.journey-circuit', { autoAlpha: 0, duration: .14 }, .7)

      journey.eventCallback('onUpdate', () => {
        const progress = journey.progress()
        onProgress(progress)
        if (progressFill) gsap.set(progressFill, { scaleX: progress })
      })

      gsap.utils.toArray<HTMLElement>('.journey-scene', page).forEach(scene => {
        const items = scene.querySelectorAll<HTMLElement>('.reveal-up')
        if (!items.length) return
        gsap.set(items, { y: 28, autoAlpha: 0 })
        gsap.to(items, {
          y: 0,
          autoAlpha: 1,
          duration: .72,
          stagger: .07,
          ease: 'power3.out',
          scrollTrigger: { trigger: scene, start: 'top 84%', toggleActions: 'play none none reverse' }
        })
        const drift = scene.querySelector<HTMLElement>('.scene-drift')
        if (!drift) return
        gsap.fromTo(drift, { y: -14 }, {
          y: 18,
          ease: 'none',
          scrollTrigger: { trigger: scene, start: 'top bottom', end: 'bottom top', scrub: mobile ? .3 : .55 }
        })
      })

      const circuit = page.querySelector('.circuit-field')
      if (circuit) {
        gsap.fromTo('.circuit-field path', { strokeDashoffset: 360 }, {
          strokeDashoffset: 0,
          ease: 'none',
          scrollTrigger: { trigger: '.process-section', start: 'top 78%', end: 'bottom 55%', scrub: true }
        })
      }

      gsap.fromTo('.destination-aura', { scale: .82, autoAlpha: .2 }, {
        scale: 1.06,
        autoAlpha: .9,
        ease: 'none',
        scrollTrigger: { trigger: '.final-cta', start: 'top 85%', end: 'center center', scrub: true }
      })

      gsap.fromTo('.timeline-rule', { scaleX: 0 }, {
        scaleX: 1,
        duration: 1.2,
        ease: 'power2.out',
        scrollTrigger: { trigger: '.timeline-track', start: 'top 78%', toggleActions: 'play none none reverse' }
      })
    }, page)

    ScrollTrigger.refresh()
    return () => {
      cancelAnimationFrame(frame)
      lenis.destroy()
      if (finePointer && !mobile) page.removeEventListener('pointermove', tiltCard)
      journeyContext.revert()
    }
  })

  return () => motion.revert()
}
