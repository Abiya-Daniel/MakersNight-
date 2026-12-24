import { useEffect, useRef, useState } from 'react'
import type * as ThreeTypes from 'three'
import type { AnimationMixer, Group, Material, Timer, WebGLRenderer } from 'three'
import { ArrowDown, ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import './developer-journey.css'

type DeveloperJourneyProps = {
  ctaPath: string
  ctaLabel: string
  eventDate: string
  venue: string
}

function DeveloperModel() {
  const stageRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState(false)

  useEffect(() => {
    const stage = stageRef.current
    const canvas = canvasRef.current
    const section = stage?.closest('.developer-journey')
    if (!stage || !canvas || !section) return

    let disposed = false
    let frameId = 0
    let mixer: AnimationMixer | null = null
    let modelScene: Group | null = null
    let renderer: WebGLRenderer | null = null
    let resizeObserver: ResizeObserver | null = null
    let timer: Timer | null = null
    let scrollTrigger: ScrollTrigger | null = null
    let cleanupScene: (() => void) | null = null

    gsap.registerPlugin(ScrollTrigger)

    void Promise.all([
      import('three'),
      import('three/examples/jsm/loaders/GLTFLoader.js')
    ]).then(([THREE, { GLTFLoader }]) => {
      if (disposed) return

      try {
        renderer = new THREE.WebGLRenderer({
          canvas,
          alpha: true,
          antialias: true,
          powerPreference: 'low-power'
        })
      } catch (renderError) {
        console.error('Unable to initialize the seated developer scene.', renderError)
        setError(true)
        return
      }

      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5))
      renderer.outputColorSpace = THREE.SRGBColorSpace
      renderer.toneMapping = THREE.ACESFilmicToneMapping
      renderer.toneMappingExposure = 1

      const scene = new THREE.Scene()
      const ambientLight = new THREE.AmbientLight(0x86b9b1, 0.72)
      scene.add(ambientLight)

      const keyLight = new THREE.DirectionalLight(0xcfd6d6, 0.72)
      keyLight.position.set(1.6, 3.2, 4)
      scene.add(keyLight)

      const rimLight = new THREE.DirectionalLight(0xcfd6d6, 2.2)
      rimLight.position.set(-2.2, 2.8, -2.6)
      scene.add(rimLight)

      const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 80)
      camera.position.set(-0.1, 1.4, 5.8)
      camera.lookAt(-0.1, 1.02, 0)

      const sceneMaterials = new Set<Material>()
      const codeLineMaterials: ThreeTypes.MeshBasicMaterial[] = []
      const addBox = (
        width: number,
        height: number,
        depth: number,
        position: [number, number, number],
        material: Material
      ) => {
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material)
        mesh.position.set(...position)
        mesh.castShadow = true
        mesh.receiveShadow = true
        scene.add(mesh)
        return mesh
      }
      const addMaterial = <T extends Material>(material: T) => {
        sceneMaterials.add(material)
        return material
      }

      const deskMaterial = addMaterial(new THREE.MeshStandardMaterial({
        color: 0x041420,
        roughness: 0.48,
        metalness: 0.2
      }))
      const surfaceMaterial = addMaterial(new THREE.MeshStandardMaterial({
        color: 0x042631,
        roughness: 0.62,
        metalness: 0.12
      }))
      const accentMaterial = addMaterial(new THREE.MeshStandardMaterial({
        color: 0x4b7273,
        roughness: 0.44,
        metalness: 0.22,
        emissive: 0x042631,
        emissiveIntensity: 0.18
      }))
      const screenMaterial = addMaterial(new THREE.MeshStandardMaterial({
        color: 0x042631,
        roughness: 0.38,
        metalness: 0.16,
        emissive: 0x86b9b1,
        emissiveIntensity: 0.28
      }))

      addBox(1.72, 0.07, 0.68, [0, 0.94, 0.37], deskMaterial)
      for (const x of [-0.75, 0.75]) {
        for (const z of [0.12, 0.62]) {
          addBox(0.045, 0.91, 0.045, [x, 0.475, z], surfaceMaterial)
        }
      }
      addBox(1.42, 0.035, 0.035, [0, 0.82, 0.13], accentMaterial)

      addBox(0.57, 0.09, 0.54, [0, 0.84, -0.2], surfaceMaterial)
      addBox(0.55, 0.62, 0.075, [0, 1.18, -0.48], surfaceMaterial)
      addBox(0.12, 0.36, 0.07, [0, 0.59, -0.2], deskMaterial)
      addBox(0.64, 0.035, 0.07, [0, 0.38, -0.2], accentMaterial)
      for (let index = 0; index < 5; index += 1) {
        const angle = (index / 5) * Math.PI * 2
        const caster = addBox(
          0.32,
          0.025,
          0.045,
          [Math.cos(angle) * 0.17, 0.12, -0.2 + Math.sin(angle) * 0.17],
          deskMaterial
        )
        caster.rotation.y = -angle
      }

      addBox(0.56, 0.025, 0.35, [0, 0.985, 0.4], deskMaterial)
      addBox(0.56, 0.36, 0.026, [0, 1.17, 0.57], deskMaterial)
      const laptopScreen = new THREE.Mesh(
        new THREE.PlaneGeometry(0.51, 0.31),
        screenMaterial
      )
      laptopScreen.position.set(0, 1.17, 0.587)
      scene.add(laptopScreen)
      for (let row = 0; row < 4; row += 1) {
        addBox(0.35 - row * 0.04, 0.006, 0.008, [0, 1.055, 0.29 + row * 0.035], accentMaterial)
      }

      const monitorMaterial = addMaterial(new THREE.MeshStandardMaterial({
        color: 0x041420,
        roughness: 0.42,
        metalness: 0.24
      }))
      addBox(0.55, 0.36, 0.035, [0.68, 1.37, 0.13], monitorMaterial)
      const monitorScreen = addMaterial(new THREE.MeshStandardMaterial({
        color: 0x042631,
        roughness: 0.4,
        metalness: 0.12,
        emissive: 0x4b7273,
        emissiveIntensity: 0.22
      }))
      const monitorFace = new THREE.Mesh(new THREE.PlaneGeometry(0.51, 0.32), monitorScreen)
      monitorFace.position.set(0.68, 1.37, 0.151)
      scene.add(monitorFace)
      addBox(0.06, 0.25, 0.05, [0.68, 1.06, 0.13], deskMaterial)
      addBox(0.28, 0.025, 0.15, [0.68, 0.95, 0.14], accentMaterial)

      for (let index = 0; index < 7; index += 1) {
        const lineMaterial = addMaterial(new THREE.MeshBasicMaterial({
          color: index % 3 === 0 ? 0xcfd6d6 : 0x86b9b1,
          transparent: true,
          opacity: 0.5,
          depthWrite: false
        }))
        codeLineMaterials.push(lineMaterial)
        const width = 0.16 + ((index * 7) % 4) * 0.045
        const line = new THREE.Mesh(new THREE.PlaneGeometry(width, 0.008), lineMaterial)
        line.position.set(0.49 + width / 2, 1.48 - index * 0.037, 0.155)
        scene.add(line)
      }

      const groundShadow = addMaterial(new THREE.MeshBasicMaterial({
        color: 0x041420,
        transparent: true,
        opacity: 0.76,
        depthWrite: false
      }))
      const shadowMesh = new THREE.Mesh(new THREE.CircleGeometry(0.84, 48), groundShadow)
      shadowMesh.rotation.x = -Math.PI / 2
      shadowMesh.scale.set(1.15, 0.45, 1)
      shadowMesh.position.set(-0.55, 0.012, -0.06)
      scene.add(shadowMesh)

      timer = new THREE.Timer()
      timer.connect(document)
      const resize = () => {
        const { width, height } = stage.getBoundingClientRect()
        if (!width || !height || !renderer) return
        camera.aspect = width / height
        camera.updateProjectionMatrix()
        renderer.setSize(width, height, false)
      }
      resizeObserver = new ResizeObserver(resize)
      resizeObserver.observe(stage)
      resize()

      const loader = new GLTFLoader()
      loader.load(
        `${import.meta.env.BASE_URL}models/male-character-in-suit.glb`,
        (gltf) => {
          if (disposed) return

          modelScene = gltf.scene
          const silhouette = addMaterial(new THREE.MeshStandardMaterial({
            color: 0x041420,
            roughness: 0.88,
            metalness: 0.04,
            emissive: 0x042631,
            emissiveIntensity: 0.1
          }))
          const sourceMaterials = new Set<Material>()
          const sourceTextures = new Set<ThreeTypes.Texture>()

          modelScene.traverse((object) => {
            if (!(object instanceof THREE.Mesh)) return
            const materials = Array.isArray(object.material) ? object.material : [object.material]
            for (const material of materials) {
              if (sourceMaterials.has(material)) continue
              sourceMaterials.add(material)
              Object.values(material).forEach((value) => {
                if (value instanceof THREE.Texture) sourceTextures.add(value)
              })
            }
            object.material = silhouette
            object.castShadow = true
            object.receiveShadow = true
            object.frustumCulled = false
          })
          sourceTextures.forEach((texture) => texture.dispose())
          sourceMaterials.forEach((material) => material.dispose())

          const bounds = new THREE.Box3().setFromObject(modelScene)
          modelScene.position.y -= bounds.min.y
          modelScene.updateMatrixWorld(true)

          const bones = new Map<string, ThreeTypes.Bone>()
          modelScene.traverse((object) => {
            if (object instanceof THREE.Bone) bones.set(object.name, object)
          })
          const requiredBones = ['n23', 'n24', 'n25', 'n26', 'n27', 'n34', 'n35', 'n36', 'n39', 'n60', 'n61', 'n62', 'n65', 'n86', 'n87', 'n88', 'n91', 'n92', 'n93']
          const missingBones = requiredBones.filter((name) => !bones.has(name))
          if (missingBones.length) {
            console.error('The supplied suit rig is missing required joints.', missingBones)
            setError(true)
            return
          }

          const restRotations = new Map<string, ThreeTypes.Quaternion>()
          const parentRestRotations = new Map<string, ThreeTypes.Quaternion>()
          bones.forEach((bone, name) => {
            restRotations.set(name, bone.quaternion.clone())
            const parentRotation = new THREE.Quaternion()
            bone.parent?.getWorldQuaternion(parentRotation)
            parentRestRotations.set(name, parentRotation)
          })
          const worldPose = (name: string, angles: [number, number, number]) => {
            const rest = restRotations.get(name)
            const parent = parentRestRotations.get(name)
            if (!rest || !parent) throw new Error(`Missing rest pose for ${name}.`)
            const [x, y, z] = angles
            const worldDelta = new THREE.Quaternion()
              .setFromAxisAngle(new THREE.Vector3(1, 0, 0), x)
              .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), y))
              .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), z))
            return parent.clone().invert().multiply(worldDelta).multiply(parent).multiply(rest).normalize()
          }
          const localPose = (name: string, axis: ThreeTypes.Vector3, angle: number) => {
            const rest = restRotations.get(name)
            if (!rest) throw new Error(`Missing rest pose for ${name}.`)
            return rest.clone().multiply(new THREE.Quaternion().setFromAxisAngle(axis, angle)).normalize()
          }

          const duration = 0.8
          const pelvis = bones.get('n23')
          if (!pelvis) throw new Error('The seated developer rig has no pelvis joint.')
          const pelvisRestPosition = pelvis.position.clone()
          const typingTimes = [0, 0.16, 0.32, 0.48, 0.64, duration]
          const idleTimes = [0, 1.5, 3]
          const walkTimes = [0, 0.2, 0.4, 0.6, 0.8]
          const typingTracks: ThreeTypes.KeyframeTrack[] = []
          const idleTracks: ThreeTypes.KeyframeTrack[] = []
          const walkTracks: ThreeTypes.KeyframeTrack[] = []
          const addWorldTrack = (
            targetTracks: ThreeTypes.KeyframeTrack[],
            name: string,
            times: number[],
            poses: [number, number, number][]
          ) => {
            const values = poses.flatMap((pose) => worldPose(name, pose).toArray())
            targetTracks.push(new THREE.QuaternionKeyframeTrack(`${name}.quaternion`, times, values))
          }
          const addLocalTrack = (
            targetTracks: ThreeTypes.KeyframeTrack[],
            name: string,
            times: number[],
            angles: number[]
          ) => {
            const values = angles.flatMap((angle) => localPose(name, new THREE.Vector3(1, 0, 0), angle).toArray())
            targetTracks.push(new THREE.QuaternionKeyframeTrack(`${name}.quaternion`, times, values))
          }

          const typingPose: Array<[string, [number, number, number]]> = [
            ['n86', [-1.22, 0, 0]], ['n91', [-1.22, 0, 0]],
            ['n87', [1.32, 0, 0]], ['n92', [1.32, 0, 0]],
            ['n24', [0.05, 0, 0]], ['n25', [0.03, 0, 0]], ['n26', [0.02, 0, 0]],
            ['n27', [0.12, 0, 0]],
            ['n34', [0, -1.15, -0.55]], ['n35', [0, -1.15, -0.55]],
            ['n60', [0, 1.15, 0.55]], ['n61', [0, 1.15, 0.55]],
            ['n36', [0.18, -0.35, -0.48]], ['n62', [0.18, 0.35, 0.48]],
            ['n39', [-0.12, 0, 0]], ['n65', [-0.12, 0, 0]],
            ['n88', [0, 0, 0]], ['n93', [0, 0, 0]]
          ]
          typingPose.forEach(([name, pose]) => {
            addWorldTrack(typingTracks, name, typingTimes, typingTimes.map(() => pose))
          })
          typingTracks.push(new THREE.VectorKeyframeTrack('n23.position', [0, duration], [
            pelvisRestPosition.x, pelvisRestPosition.y - 0.18, pelvisRestPosition.z,
            pelvisRestPosition.x, pelvisRestPosition.y - 0.18, pelvisRestPosition.z
          ]))

          const idlePose = typingPose.map(([name, pose]) => {
            if (name === 'n27') return [name, [0.04, -0.13, 0] as [number, number, number]] as const
            if (name === 'n34') return [name, [0, -0.96, -0.12] as [number, number, number]] as const
            if (name === 'n60') return [name, [0, 0.96, 0.12] as [number, number, number]] as const
            return [name, pose] as const
          })
          idlePose.forEach(([name, pose]) => {
            const poses = idleTimes.map((_, index) => {
              if (name === 'n24') return [pose[0] + (index === 1 ? 0.025 : 0), pose[1], pose[2]] as [number, number, number]
              if (name === 'n27') return [pose[0] + (index === 1 ? -0.025 : 0), pose[1], pose[2]] as [number, number, number]
              return pose
            })
            addWorldTrack(idleTracks, name, idleTimes, poses)
          })
          idleTracks.push(new THREE.VectorKeyframeTrack('n23.position', idleTimes, [
            pelvisRestPosition.x, pelvisRestPosition.y - 0.18, pelvisRestPosition.z,
            pelvisRestPosition.x, pelvisRestPosition.y - 0.16, pelvisRestPosition.z,
            pelvisRestPosition.x, pelvisRestPosition.y - 0.18, pelvisRestPosition.z
          ]))

          const walkCycle: Array<[string, [number, number, number][]]> = [
            ['n86', [[0.38, 0, 0], [0, 0, 0], [-0.38, 0, 0], [0, 0, 0], [0.38, 0, 0]]],
            ['n91', [[-0.38, 0, 0], [0, 0, 0], [0.38, 0, 0], [0, 0, 0], [-0.38, 0, 0]]],
            ['n87', [[0.32, 0, 0], [0.08, 0, 0], [0.02, 0, 0], [0.08, 0, 0], [0.32, 0, 0]]],
            ['n92', [[0.02, 0, 0], [0.08, 0, 0], [0.32, 0, 0], [0.08, 0, 0], [0.02, 0, 0]]],
            ['n34', [[0.12, -0.18, -0.92], [0.12, -0.18, -1.12], [0.12, -0.18, -0.92], [0.12, -0.18, -0.72], [0.12, -0.18, -0.92]]],
            ['n60', [[0.12, 0.18, 0.92], [0.12, 0.18, 0.72], [0.12, 0.18, 0.92], [0.12, 0.18, 1.12], [0.12, 0.18, 0.92]]],
            ['n24', [[0.02, 0, 0], [-0.015, 0, 0], [0.02, 0, 0], [0.045, 0, 0], [0.02, 0, 0]]],
            ['n27', [[0, 0.03, 0], [0, 0, 0], [0, -0.03, 0], [0, 0, 0], [0, 0.03, 0]]]
          ]
          walkCycle.forEach(([name, poses]) => {
            addWorldTrack(walkTracks, name, walkTimes, poses)
          })
          walkTracks.push(new THREE.VectorKeyframeTrack('n23.position', walkTimes, [
            pelvisRestPosition.x, pelvisRestPosition.y, pelvisRestPosition.z,
            pelvisRestPosition.x, pelvisRestPosition.y + 0.025, pelvisRestPosition.z,
            pelvisRestPosition.x, pelvisRestPosition.y, pelvisRestPosition.z,
            pelvisRestPosition.x, pelvisRestPosition.y - 0.015, pelvisRestPosition.z,
            pelvisRestPosition.x, pelvisRestPosition.y, pelvisRestPosition.z
          ]))

          const fingerChains = [
            ['n40', 'n41'], ['n44', 'n45'], ['n48', 'n49'], ['n52', 'n53'], ['n56', 'n57'],
            ['n66', 'n67'], ['n70', 'n71'], ['n74', 'n75'], ['n78', 'n79'], ['n82', 'n83']
          ]
          fingerChains.forEach((chain, fingerIndex) => {
            chain.forEach((boneName, segmentIndex) => {
              if (!bones.has(boneName)) return
              const phase = fingerIndex * 1.25 + segmentIndex * 0.55
              const angles = typingTimes.map((time) => {
                const press = Math.max(0, Math.sin((time / duration) * Math.PI * 4 + phase))
                return (segmentIndex === 0 ? 0.08 : 0.04) + press * (segmentIndex === 0 ? 0.17 : 0.11)
              })
              addLocalTrack(typingTracks, boneName, typingTimes, angles)
              addLocalTrack(idleTracks, boneName, idleTimes, idleTimes.map(() => segmentIndex === 0 ? 0.1 : 0.05))
            })
          })

          const walkClip = new THREE.AnimationClip('WalkToDesk', 0.8, walkTracks)
          const typingClip = new THREE.AnimationClip('SeatedTyping', duration, typingTracks)
          const idleClip = new THREE.AnimationClip('SeatedIdle', 3, idleTracks)
          mixer = new THREE.AnimationMixer(modelScene)
          const walkAction = mixer.clipAction(walkClip)
          const typingAction = mixer.clipAction(typingClip)
          const idleAction = mixer.clipAction(idleClip)
          walkAction.setLoop(THREE.LoopRepeat, Infinity)
          typingAction.setLoop(THREE.LoopRepeat, Infinity)
          idleAction.setLoop(THREE.LoopRepeat, Infinity)
          walkAction.setEffectiveWeight(1)
          typingAction.setEffectiveWeight(0)
          idleAction.setEffectiveWeight(0)
          walkAction.play()
          typingAction.play()
          idleAction.play()

          const walkStartX = -0.55
          const seatedX = -0.02
          const character = new THREE.Group()
          character.position.set(walkStartX, 0, -0.12)
          character.scale.setScalar(1.02)
          character.add(modelScene)
          scene.add(character)

          const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
          if (reducedMotion) {
            walkAction.setEffectiveWeight(0)
            typingAction.setEffectiveWeight(0)
            idleAction.setEffectiveWeight(1)
            idleAction.paused = true
            idleAction.time = 0
            character.position.x = seatedX
            shadowMesh.position.x = seatedX
            mixer.update(0)
          } else {
            const cameraStart = camera.position.clone()
            const cameraEnd = new THREE.Vector3(0, 1.55, 6.4)
            const targetStart = new THREE.Vector3(-0.1, 1.02, 0)
            const targetEnd = new THREE.Vector3(-0.05, 1.08, 0)
            scrollTrigger = ScrollTrigger.create({
              trigger: section,
              start: 'top top',
              end: 'bottom top',
              scrub: 1.1,
              onUpdate: (self) => {
                const progress = self.progress
                const smoothStep = (value: number) => {
                  const clamped = Math.max(0, Math.min(1, value))
                  return clamped * clamped * (3 - 2 * clamped)
                }
                const seated = smoothStep(progress / 0.34)
                const typing = smoothStep((progress - 0.48) / 0.2)
                walkAction.setEffectiveWeight(1 - seated)
                typingAction.setEffectiveWeight(seated * typing)
                idleAction.setEffectiveWeight(seated * (1 - typing))
                camera.position.lerpVectors(cameraStart, cameraEnd, progress)
                camera.lookAt(targetStart.clone().lerp(targetEnd, progress))
                character.position.x = walkStartX + seated * (seatedX - walkStartX)
                character.scale.setScalar(1.02 - progress * 0.04)
                shadowMesh.position.x = character.position.x
              }
            })
          }

          cleanupScene = () => {
            const geometries = new Set<ThreeTypes.BufferGeometry>()
            const materials = new Set<ThreeTypes.Material>(sceneMaterials)
            scene.traverse((object) => {
              if (!(object instanceof THREE.Mesh)) return
              geometries.add(object.geometry)
              const meshMaterials = Array.isArray(object.material) ? object.material : [object.material]
              meshMaterials.forEach((material) => materials.add(material))
            })
            geometries.forEach((geometry) => geometry.dispose())
            materials.forEach((material) => material.dispose())
          }

          ScrollTrigger.refresh()
          setReady(true)

          const render = (time: number) => {
            if (disposed || !renderer) return
            timer?.update(time)
            const delta = Math.min(timer?.getDelta() ?? 0, 0.05)
            mixer?.update(delta)
            const elapsed = timer?.getElapsed() ?? 0
            screenMaterial.emissiveIntensity = 0.24 + Math.sin(elapsed * 1.7) * 0.035
            monitorScreen.emissiveIntensity = 0.2 + Math.sin(elapsed * 1.15 + 0.8) * 0.025
            codeLineMaterials.forEach((material, index) => {
              material.opacity = 0.25 + ((Math.sin(elapsed * 1.4 + index) + 1) / 2) * 0.32
            })
            renderer.render(scene, camera)
            frameId = window.requestAnimationFrame(render)
          }
          frameId = window.requestAnimationFrame(render)
        },
        undefined,
        (loadError) => {
          console.error('Unable to load the seated suit character GLB.', loadError)
          if (!disposed) setError(true)
        }
      )

    }).catch((importError: unknown) => {
      console.error('Unable to load the Three.js workstation viewer.', importError)
      if (!disposed) setError(true)
    })

    return () => {
      disposed = true
      window.cancelAnimationFrame(frameId)
      resizeObserver?.disconnect()
      scrollTrigger?.kill()
      mixer?.stopAllAction()
      cleanupScene?.()
      timer?.dispose()
      renderer?.dispose()
    }
  }, [])

  return (
    <div className="developer-model-stage" ref={stageRef}>
      <canvas
        className="developer-model-canvas"
        ref={canvasRef}
        role="img"
        aria-label="A suited, faceless shadow silhouette walking to a desk, sitting down, and typing on a laptop"
      />
      {!ready && !error && <span className="model-status">PREPARING WORKSPACE</span>}
      {error && <span className="model-status model-status-error" role="status">The character scene could not be loaded.</span>}
      <span className="scene-caption" aria-hidden="true">BUILD SOMETHING THAT MATTERS.</span>
    </div>
  )
}

export default function DeveloperJourney({ ctaPath, ctaLabel, eventDate, venue }: DeveloperJourneyProps) {
  const sectionRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const section = sectionRef.current
    if (!section || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    gsap.registerPlugin(ScrollTrigger)
    const letters = section.querySelectorAll('.title-letter')
    const titleTween = gsap.fromTo(letters, {
      y: 28,
      opacity: 0,
      filter: 'blur(6px)'
    }, {
      y: 0,
      opacity: 1,
      filter: 'blur(0px)',
      duration: 0.72,
      stagger: 0.035,
      ease: 'power3.out',
      scrollTrigger: {
        trigger: section,
        start: 'top 80%',
        once: true
      }
    })

    return () => {
      titleTween.scrollTrigger?.kill()
      titleTween.kill()
    }
  }, [])

  return (
    <section className="developer-journey" ref={sectionRef} id="home">
      <div className="journey-stage">
        <div className="journey-atmosphere" aria-hidden="true">
          <div className="atmosphere-beam" />
          <div className="atmosphere-haze" />
          <div className="atmosphere-grid" />
        </div>
        <div className="journey-copy">
          <p className="journey-overline">MAKER&apos;S NIGHT / 2026</p>
          <h1 className="journey-title" aria-label="Maker's Night">
            <span className="title-line">{Array.from("MAKER'S").map((letter, index) => (
              <span className="title-letter" aria-hidden="true" key={`maker-${index}`}>{letter}</span>
            ))}</span>
            <span className="title-line title-accent">
              {Array.from('NIGHT').map((letter, index) => (
                <span className="title-letter" aria-hidden="true" key={`night-${index}`}>{letter}</span>
              ))}
              <small>26</small>
            </span>
          </h1>
          <p className="journey-description">One more line of code. One more idea worth building. Then a room full of people ready to make it real.</p>
          <div className="journey-meta">
            <span><small>WHEN</small>{eventDate}</span>
            <span><small>WHERE</small>{venue}</span>
          </div>
          <div className="journey-actions">
            <Link className="journey-register" to={ctaPath}>{ctaLabel}<ArrowUpRight size={17} /></Link>
            <a className="journey-scroll" href="#about"><span>SCROLL TO EXPLORE</span><ArrowDown size={16} /></a>
          </div>
        </div>
        <DeveloperModel />
        <div className="journey-footer">
          <span>THINK BEYOND · BUILD TOGETHER · MAKE IT REAL</span>
          <span>SCROLL TO EXPLORE ↓</span>
        </div>
      </div>
    </section>
  )
}
