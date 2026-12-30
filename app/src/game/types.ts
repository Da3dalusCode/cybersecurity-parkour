import type { Vector3 } from 'three'

// World meters. Y up, feet at position.y, yaw = atan2(forward.x, forward.z).
export type Point = [number, number, number]
export type Box = {
  x: number; y: number; z: number // center
  w: number; h: number; d: number // full extents
  kind?: 'wall'|'desk'|'obstacle'|'stair'|'floor'|'rail'|'low'|'ramp'|'prop'
  ramp?: 'x'|'-x'|'z'|'-z' // rises from bottom to top in this direction
  label?: string
}
export interface Task {
  title: string
  point: Point // feet on the floor at goal
  radius: number
  fixtures?: string[] // also accept contact with these nearby objects
  hint: string
  camera: Point // CCTV position for replay
  room: string
  done?: string // confirmation on arrival
  via?: Point[] // approach doorways for navigation if needed
}
export type Action = 'idle'|'walk'|'run'|'jump'|'fall'|'land'|'vault'|'slide'|'wallrun'|'recover'|'roll'|'climb'|'stumble'
export type RollStyle = 'forward'|'dive'
export interface MotionFrame {
  rollStyle?: RollStyle // a landing roll uses the original safety tuck
  vaultDistance?: number
  limp?: number
  position: Vector3
  velocity: Vector3
  yaw: number
  grounded: boolean
  action: Action
  progress: number // [0,1] through current stunt
  handTarget?: Vector3 // world point of support
  handSide?: 'left'|'right'
  wallNormal?: Vector3
  shout: number // 0..1
  groundAt: (x: number, z: number, maxY?: number) => number // top surface below maxY
}
export interface Input {
  rush?: boolean
  x: number; z: number // normalized WORLD direction with analog magnitude
  boost?: boolean
  penalty?: number
  sprint: boolean
  jump: boolean // rising edge
  held: boolean // jump held
  slide: boolean // held
  roll?: boolean // rising edge
}
export interface MoveEvent {
  rollStyle?: RollStyle
  perfect?: boolean
  landingSpeed?: number
  type: 'jump'|'vault'|'slide'|'wallrun'|'walljump'|'land'|'impact'|'recover'|'roll'|'climb'|'step'|'stumble'
  strength?: number
  bone?: string
  impulse?: Vector3
  point?: Vector3
}
export interface Controller {
  frame: MotionFrame
  setObstacles: (boxes: readonly Box[]) => void
  reset: (point: Point, yaw?: number) => void
  step: (input: Input, dt: number) => void
  knock: (impulse: Vector3) => void
}
