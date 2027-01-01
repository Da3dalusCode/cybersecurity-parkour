import type { MoveEvent } from './types'
export const shouts=[
  {file:'andrew-1',duration:1.16},
  {file:'andrew-2',duration:1.18},
] as const

// Studio takes are static local assets. The game never contacts a voice service.
class OfficeAudio {
  private ctx?: AudioContext
  private noise?: AudioBuffer
  private bus?: GainNode
  private talk?: AudioBufferSourceNode
  private takes=new Map<string,Promise<AudioBuffer|null>>()
  private track?:Promise<AudioBuffer>
  private music?:AudioBuffer
  private player?:AudioBufferSourceNode
  private mix?:GainNode
  private offset=0
  private started=0
  private generation=0
  private n=0
  on=true

  private context(){
    return this.ctx??=new AudioContext()
  }
  private take(id:string){
    const cached=this.takes.get(id)
    if(cached)return cached
    const pending=this.decode(id)
    this.takes.set(id,pending)
    return pending
  }
  private async decode(id:string){
    try{
      const version=id==='briefing'?'?v=4':id==='casino-win'?'?v=2':''
      const r=await fetch(import.meta.env.BASE_URL+'audio/'+id+'.mp3'+version)
      if(r.ok)return await this.context().decodeAudioData(await r.arrayBuffer())
    }catch{ /* Captions remain visible if audio can't load. */ }
    return null
  }
  unlock(enabled:boolean,shift?:number) {
    this.on=enabled
    if (!enabled) {this.stop(); return}
    try {
      const ctx=this.context()
      if (!this.bus) {
        this.bus=ctx.createGain()
        this.bus.connect(ctx.destination)
        this.noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate)
        const a=this.noise.getChannelData(0)
        for (let i=0;i<a.length;i++) a[i]=2*Math.random()-1
      }
      this.bus!.gain.value=.45
      void ctx.resume().catch(()=>{})
      // Preload only the lines reachable here. A slow briefing download
      // must never block a yell, a win or a clip from a different shift.
      if(shift!==undefined){
        for(const t of shouts)void this.take(t.file)
        void this.take('encore')
        if(shift===3)void this.take('casino-win')
        if(shift===4)void this.take('sam')
        if(shift===6)void this.take('clusters')
        if(shift===7)void this.take('briefing')
      }
    } catch { /* Captions work without a sound device. */ }
  }
  // Out of Office has 52 bars at 120 BPM. Loop inside the recorded overlap
  // so neither MP3 padding nor the encoder's edge fades interrupt the beat.
  private readonly loopStart=.25
  private readonly loopLength=104
  async loadMusic(){
    const ctx=this.context()
    const resumed=ctx.resume()
    this.track??=fetch(import.meta.env.BASE_URL+'audio/out-of-office.mp3?v=2').then(async response=>{
      if(!response.ok)throw Error('Music unavailable')
      return ctx.decodeAudioData(await response.arrayBuffer())
    }).catch(error=>{this.track=undefined;throw error})
    const [buffer]=await Promise.all([this.track,resumed])
    this.music=buffer
  }
  playMusic(play:boolean){
    const ctx=this.ctx
    if(!ctx||!this.music||play===!!this.player)return
    if(!play){
      const at=this.offset+ctx.currentTime-this.started
      this.offset=at<this.loopStart?at:this.loopStart+(at-this.loopStart)%this.loopLength
      this.player!.stop()
      this.player!.disconnect()
      this.player=undefined
      return
    }
    if(!this.mix){
      this.mix=ctx.createGain()
      this.mix.connect(ctx.destination)
    }
    const player=this.player=ctx.createBufferSource()
    player.buffer=this.music
    player.loop=true
    player.loopStart=this.loopStart
    player.loopEnd=this.loopStart+this.loopLength
    player.connect(this.mix)
    this.started=ctx.currentTime
    this.mix.gain.cancelScheduledValues(this.started)
    this.mix.gain.setValueAtTime(0,this.started)
    this.duckMusic()
    player.start(0,this.offset)
  }
  private duckMusic(){
    if(!this.player||!this.mix||!this.ctx)return
    this.mix.gain.setTargetAtTime(this.talk ? .045 : .16,this.ctx.currentTime,this.talk ? .025 : .14)
  }
  stop(){
    if (this.bus) this.bus.gain.value=0
    this.stopVoice()
  }
  stopVoice(){
    this.generation++
    this.talk?.stop()
    this.talk=undefined
    this.duckMusic()
  }
  async yell(id=++this.n) {
    return this.speak(shouts[(id-1)%shouts.length].file,false)
  }
  alarm(){
    this.cue(95,370,.18,.09,0,true)
    void this.speak('sam')
  }
  briefing(){this.consoleKey();void this.speak('briefing')}
  // Both takes share one timeline so the horn and punch line stay in sync,
  // even if the runner leaves the table immediately after the ball drops.
  casinoWin(){return this.speak('casino-win')}
  perform(){return this.speak('encore')}
  consoleKey(){this.cue(1250,220,.09,.33,0,true);this.cue(970,970,.14,.092,.03)}
  knock(){
    for(const delay of [0,.135]){
      this.cue(310,85,.1,.23,delay,true)
      this.cue(148,74,.13,.3,delay)
    }
  }
  clusterCheck(){
    this.cue(1500,245,.098,.43,.44,true)
    this.cue(1120,1120,.18,.11,1.11)
    this.cue(1660,1660,.26,.11,1.21)
  }
  rumble(){
    this.cue(61,41,.84,.11)
    this.cue(140,70,.94,.35,.015,true)
    this.cue(2622,1400,.17,.045,.18,true)
  }
  balanced(){
    this.cue(155,40,.82,.49)
    this.cue(800,5600,.84,.38,.04,true)
    this.cue(2000,550,.8,.35,.11,true)
    void this.speak('clusters')
  }
  shutdown(){
    this.cue(1220,85,.68,.085,.22)
    this.cue(1850,270,.66,.12,.32,true)
    this.cue(180,40,.19,.57,.85)
  }
  private async speak(id:string,priority=true) {
    const ctx=this.ctx, bus=this.bus
    if (!this.on||!ctx||!bus)return
    const generation=++this.generation
    let buffer=await this.take(id)
    if(!buffer&&!priority){
      const alternative=shouts.find(t=>t.file!==id)
      if(alternative)buffer=await this.take(alternative.file)
    }
    if(!this.on||generation!==this.generation)return
    if(priority&&this.talk){this.talk.stop();this.talk=undefined}
    if (!buffer||this.talk)return
    const source=this.talk=ctx.createBufferSource()
    source.buffer=buffer
    source.connect(bus)
    // Two quiet reflections give the dry takes the same room as the footsteps.
    for(const [delay,amount] of [[.037,.14],[.087,.06]]){
      const wall=ctx.createDelay(.1),gain=ctx.createGain()
      gain.gain.value=amount;wall.delayTime.value=delay
      source.connect(wall).connect(gain).connect(bus)
    }
    this.duckMusic()
    source.onended=()=>{if(this.talk===source){this.talk=undefined;this.duckMusic()}}
    source.start()
  }
  // Short physical cues. The same noise buffer drives leather, paper and cloth.
  private cue(f:number, end:number, length:number, volume:number, wait=0, rough=false) {
    const c=this.ctx
    if(!this.on||!c||!this.bus) return
    const t=c.currentTime+wait
    const gain=c.createGain()
    gain.gain.setValueAtTime(.0001,t)
    gain.gain.exponentialRampToValueAtTime(volume,t+.007)
    gain.gain.exponentialRampToValueAtTime(.0001,t+length)
    gain.connect(this.bus)
    if (rough) {
      const source=c.createBufferSource(), filter=c.createBiquadFilter()
      source.buffer=this.noise!
      filter.type='bandpass'
      filter.frequency.setValueAtTime(f,t)
      filter.frequency.exponentialRampToValueAtTime(end,t+length)
      source.connect(filter).connect(gain)
      source.start(t,Math.random()*.3)
      source.stop(t+length)
    } else {
      const osc=c.createOscillator()
      osc.frequency.setValueAtTime(f,t)
      osc.frequency.exponentialRampToValueAtTime(end,t+length)
      osc.connect(gain)
      osc.start(t);osc.stop(t+length)
    }
  }
  step({type,strength=1}:MoveEvent) {
    if (type==='step'||type==='land'||type==='impact'||type==='vault') {
      const step=type==='step', hard=type==='impact'
      const s=step?.25+.15*strength:.6+strength
      this.cue(step?135:110,45,step?.105:.21,s*.26)
      this.cue(800+Math.random()*300,hard?140:380,hard?.33:.14,s*.65,0,true)
      if(step) this.cue(2700,750,.075,.11,.035,true)
    }
    if (['vault','slide','wallrun','walljump','jump','roll'].includes(type))
      this.cue(1100,type==='slide'?650:260,type==='slide'?.55:.33,.22,.02,true)
  }
  rouletteClick(){
    this.cue(2160,960,.032,.115,0,true)
    this.cue(790,450,.044,.065)
  }
  coffee(){this.cue(310,1540,.41,.13);this.cue(480,2200,.29,.11,.1,true)}
  perfect(){
    this.cue(2360,560,.068,.39,0,true)
    this.cue(970,1340,.17,.12,.025)
  }
  charged(){this.cue(470,1650,.22,.1);this.cue(1660,1570,.28,.09,.13)}
  hatTrick(){
    // Stamp the card, then ring the desk bell.
    this.cue(180,56,.2,.34)
    this.cue(830,350,.085,.47,0,true)
    this.cue(1890,1880,.5,.12,.07)
    this.cue(1904,1900,.46,.09,.073)
  }
  rush(){
    this.cue(190,45,.37,.45)
    this.cue(340,4100,.65,.53,0,true)
    this.cue(1900,280,.52,.27,.21,true)
  }
  tea(){
    // A small porcelain clink as the cup comes off the saucer.
    this.cue(910,300,.07,.19,0,true)
    this.cue(2340,2330,.27,.086)
    this.cue(3590,3570,.15,.055)
    this.cue(2352,2340,.17,.055,.106)
  }
  ouch(){
    this.cue(1290,180,.073,.49,0,true)
    this.cue(185,53,.18,.5,.03)
    this.cue(760,155,.48,.18,.16)
  }
  memo(){this.cue(2700,6500,.22,.22,0,true);this.cue(1120,1740,.12,.09,.02)}
  errand(id:number) {
    if(id===0){
      // Roller motor, the feed clutch and a sheet snapping free.
      this.cue(151,226,.53,.105)
      this.cue(610,1260,.48,.24,0,true)
      this.cue(1037,370,.115,.36,.33,true)
      this.cue(1360,5710,.39,.42,.475,true)
    }else if(id===1){
      this.cue(410,1670,.53,.43,0,true)
      for(let i=0;i<7;i++)this.cue(621+i*71,1830,.054,.038,i*.046)
      this.cue(187,83,.19,.38,.536,true)
    }else{
      this.cue(2600,520,.085,.31,.249,true)
      this.cue(1672,1672,.214,.185,.604)
      this.cue(2111,2111,.156,.088,.69)
    }
  }
  refill(){
    this.cue(800,2700,.81,.28,0,true)
    for(let i=0;i<8;i++)this.cue(385+i*50,700+i*50,.08,.026,i*.085)
    this.cue(1680,400,.086,.13,1.08,true)
  }
  stamp(){
    this.cue(130,38,.25,.3)
    this.cue(480,2200,.13,.48,.02,true)
    this.cue(1350,1350,.35,.14,.09)
  }
}
export const sound = new OfficeAudio()
