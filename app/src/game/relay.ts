// The four elbow switches have two adjacent exits. Rotation 0 joins north
// and east, then each tap turns the elbow clockwise by a quarter turn.
export class Relay {
  readonly mirror:boolean
  readonly turns=[0,0,0,0]
  readonly angles:number[]
  private readonly target:number[]
  constructor(frame:number){
    this.mirror=!!(frame&1)
    this.target=this.mirror?[2,3,1,0]:[3,2,0,1]
    this.angles=this.target.map((a,i)=>(a+1+((frame>>(1+i*2))%3))%4)
  }
  rotate(i:number){
    if(!Number.isInteger(i)||i<0||i>3)return
    this.angles[i]=(this.angles[i]+1)%4
    this.turns[i]=(this.turns[i]+1)%4
  }
  get connected(){
    const first=this.angles.findIndex((a,i)=>a!==this.target[i])
    return first===-1?4:first
  }
}
