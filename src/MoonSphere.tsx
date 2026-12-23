import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react'
import * as THREE from 'three'

export type MoonSceneHandle = {
  setJourneyProgress: (progress: number) => void
}

type MoonSphereProps = {
  reducedMotion: boolean
}

const MoonSphere = forwardRef<MoonSceneHandle, MoonSphereProps>(function MoonSphere({ reducedMotion }, ref) {
  const hostRef = useRef<HTMLDivElement>(null)
  const journeyProgress = useRef(0)

  useImperativeHandle(ref, () => ({
    setJourneyProgress: progress => {
      journeyProgress.current = THREE.MathUtils.clamp(progress, 0, 1)
    }
  }), [])

  useEffect(() => {
    const host = hostRef.current
    if (!host) return

    host.dataset.fallback = 'false'
    host.dataset.loaded = 'false'

    const isMobile = window.matchMedia('(max-width: 760px)').matches
    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: !isMobile && window.devicePixelRatio <= 1.5,
        powerPreference: 'high-performance'
      })
    } catch (error) {
      host.dataset.fallback = 'true'
      console.error('WebGL could not start; showing the static moon artwork instead.', error)
      return
    }

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(36, 1, .1, 100)
    camera.position.set(0, 0, 6.45)

    const lunarGroup = new THREE.Group()
    const geometry = new THREE.SphereGeometry(1.72, isMobile ? 96 : 160, isMobile ? 96 : 160)
    geometry.setAttribute('uv2', geometry.attributes.uv.clone())

    const material = new THREE.MeshStandardMaterial({
      color: 0xe7e6e2,
      roughness: .96,
      metalness: .015,
      displacementScale: .024,
      bumpScale: .035,
      aoMapIntensity: .7
    })
    const moon = new THREE.Mesh(geometry, material)
    lunarGroup.add(moon)

    const atmosphere = new THREE.Mesh(
      new THREE.SphereGeometry(1.755, 128, 128),
      new THREE.ShaderMaterial({
        uniforms: { rimColor: { value: new THREE.Color(0x8db7ee) } },
        vertexShader: `
          varying vec3 vNormal;
          varying vec3 vViewPosition;
          void main() {
            vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
            vNormal = normalize(normalMatrix * normal);
            vViewPosition = -viewPosition.xyz;
            gl_Position = projectionMatrix * viewPosition;
          }
        `,
        fragmentShader: `
          uniform vec3 rimColor;
          varying vec3 vNormal;
          varying vec3 vViewPosition;
          void main() {
            float facing = max(dot(normalize(vNormal), normalize(vViewPosition)), 0.0);
            float rim = pow(1.0 - facing, 3.2);
            gl_FragColor = vec4(rimColor, rim * 0.42);
          }
        `,
        side: THREE.BackSide,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      })
    )
    lunarGroup.add(atmosphere)
    scene.add(lunarGroup)

    scene.add(new THREE.HemisphereLight(0xdce7fb, 0x121722, 1.05))
    const keyLight = new THREE.DirectionalLight(0xfff9ef, 3)
    keyLight.position.set(-4, 2.8, 5)
    scene.add(keyLight)
    const rimLight = new THREE.DirectionalLight(0x7198d5, 1.45)
    rimLight.position.set(4, .4, -3)
    scene.add(rimLight)

    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.08
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1 : 1.55))
    renderer.setClearColor(0x000000, 0)
    host.appendChild(renderer.domElement)

    let disposed = false
    let visible = true
    let frame = 0
    let lastTime = 0
    let spin = 0
    let colorLoaded = false
    let heightLoaded = false
    let textureFailed = false
    const pointer = { x: 0, y: 0 }
    const pointerTarget = { x: 0, y: 0 }
    const textureLoader = new THREE.TextureLoader()

    const markLoaded = () => {
      if (colorLoaded && heightLoaded && !textureFailed) host.dataset.loaded = 'true'
    }
    const handleTextureError = (error: unknown) => {
      if (disposed || textureFailed) return
      textureFailed = true
      host.dataset.fallback = 'true'
      console.error('Lunar texture failed to load; showing the static moon artwork instead.', error)
    }
    const anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), isMobile ? 2 : 8)

    const colorMap = textureLoader.load('/moon-color.jpg', texture => {
      if (disposed) return
      texture.colorSpace = THREE.SRGBColorSpace
      texture.anisotropy = anisotropy
      colorLoaded = true
      markLoaded()
    }, undefined, handleTextureError)
    const heightMap = textureLoader.load('/moon-height.jpg', texture => {
      if (disposed) return
      texture.colorSpace = THREE.NoColorSpace
      texture.anisotropy = anisotropy
      heightLoaded = true
      markLoaded()
    }, undefined, handleTextureError)
    material.map = colorMap
    material.displacementMap = heightMap
    material.bumpMap = heightMap
    material.aoMap = heightMap
    material.needsUpdate = true

    const resize = () => {
      const { width, height } = host.getBoundingClientRect()
      if (!width || !height) return
      renderer.setSize(width, height, false)
      camera.aspect = width / height
      camera.updateProjectionMatrix()
      if (reducedMotion) renderer.render(scene, camera)
    }
    const observer = new ResizeObserver(resize)
    observer.observe(host)
    window.addEventListener('resize', resize, { passive: true })

    const draw = (time: number) => {
      frame = 0
      const delta = lastTime ? Math.min((time - lastTime) / 1000, .05) : 0
      lastTime = time
      const progress = journeyProgress.current
      const page = host.closest<HTMLElement>('.makers-site')
      const pointerX = parseFloat(page?.style.getPropertyValue('--pointer-nx') || '')
      const pointerY = parseFloat(page?.style.getPropertyValue('--pointer-ny') || '')
      if (Number.isFinite(pointerX)) pointerTarget.x = THREE.MathUtils.clamp(pointerX * 2, -1, 1)
      if (Number.isFinite(pointerY)) pointerTarget.y = THREE.MathUtils.clamp(pointerY * 2, -1, 1)
      pointer.x += (pointerTarget.x - pointer.x) * .035
      pointer.y += (pointerTarget.y - pointer.y) * .035

      camera.position.z = 6.45 + progress * .55
      camera.position.x = pointer.x * .08
      camera.position.y = -pointer.y * .06
      camera.lookAt(0, 0, 0)
      lunarGroup.rotation.x += ((pointer.y * .05 + progress * .08) - lunarGroup.rotation.x) * .03
      lunarGroup.rotation.z += ((-pointer.x * .04) - lunarGroup.rotation.z) * .03
      spin += delta * (reducedMotion ? 0 : .02)
      lunarGroup.rotation.y = spin + progress * .55
      lunarGroup.position.y = reducedMotion ? 0 : Math.sin(time * .00026) * .042
      lunarGroup.position.x = reducedMotion ? 0 : Math.cos(time * .00018) * .018
      keyLight.position.x = -4 + progress * 2.4 + pointer.x * .6
      keyLight.position.y = 2.8 - progress * .8
      keyLight.intensity = 2.75 + progress * .55 + Math.sin(time * .00032) * .1
      rimLight.intensity = 1.35 + progress * .35 + Math.sin(time * .00022) * .05

      renderer.render(scene, camera)
      if (!reducedMotion && visible) frame = requestAnimationFrame(draw)
    }

    const startRendering = () => {
      if (disposed || reducedMotion || !visible || frame) return
      frame = requestAnimationFrame(draw)
    }
    const visibilityObserver = new IntersectionObserver(entries => {
      visible = entries[0]?.isIntersecting ?? false
      if (visible && !reducedMotion) startRendering()
      else if (frame) {
        cancelAnimationFrame(frame)
        frame = 0
      }
      if (visible && reducedMotion) renderer.render(scene, camera)
    })
    visibilityObserver.observe(host)

    resize()
    if (reducedMotion) renderer.render(scene, camera)
    else startRendering()

    return () => {
      disposed = true
      cancelAnimationFrame(frame)
      observer.disconnect()
      visibilityObserver.disconnect()
      window.removeEventListener('resize', resize)
      colorMap.dispose()
      heightMap.dispose()
      geometry.dispose()
      material.dispose()
      atmosphere.geometry.dispose()
      ;(atmosphere.material as THREE.Material).dispose()
      renderer.dispose()
      renderer.domElement.remove()
    }
  }, [reducedMotion])

  return (
    <div className="moon-3d-stage" ref={hostRef} aria-hidden="true">
      <img className="moon-fallback" src="/moon.svg" alt="" />
    </div>
  )
})

export default MoonSphere
