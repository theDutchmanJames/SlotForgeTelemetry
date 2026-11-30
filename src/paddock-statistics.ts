// A timing-v1 session (paddock-schema.ts: $defs.active), with the fields read here. A withdrawn one has state 'withdrawn' and is skipped.
type TimingLap={endedAtMs:number;durationMs:number;valid:boolean;pit:boolean;recordEligible:boolean;countsForDistance:boolean;distanceM:number|null};
type TimingParticipant={id:string;kind:string;carId:string|null;laps:TimingLap[]};
type TimingSession={state:string;type:string;participants:TimingParticipant[];standings:{participantId:string;position:number|null;status:string}[]};
function requiresCorrection(session: TimingSession){
    return session.state==='active'&&session.participants.some(p=>{
      let previousEnd=-1;
      return [...p.laps].sort((a,b)=>a.endedAtMs-b.endedAtMs).some(l=>{const overlap=l.endedAtMs-l.durationMs<previousEnd;previousEnd=l.endedAtMs;return overlap;});
    });
  }
  function statistics(session: TimingSession,participant: TimingParticipant,safe=!requiresCorrection(session)){
    const included=session.state==='active'&&safe&&participant.kind==='physical'&&!!participant.carId;
    const laps=included?participant.laps:[],valid=laps.filter(l=>l.valid&&!l.pit),eligible=valid.filter(l=>l.recordEligible),distance=laps.filter(l=>l.countsForDistance);
    return {validLaps:valid.length,recordEligibleLaps:eligible.length,bestLapMs:eligible.length?Math.min(...eligible.map(l=>l.durationMs)):null,averageLapMs:valid.length?valid.reduce((n,l)=>n+l.durationMs,0)/valid.length:null,measuredTimeMs:valid.reduce((n,l)=>n+l.durationMs,0),distanceM:distance.reduce((n,l)=>n+(l.distanceM??0),0),distanceComplete:distance.every(l=>l.distanceM!==null),wins:included&&session.type!=='practice'&&session.type!=='qualifying'&&session.standings.some(s=>s.participantId===participant.id&&s.position===1&&s.status==='finished')?1:0};
  }
  function summaries(session: TimingSession){const safe=!requiresCorrection(session);return session.state==='active'?session.participants.map(p=>({participantId:p.id,carId:p.carId,included:safe&&p.kind==='physical'&&!!p.carId,statistics:statistics(session,p,safe)})):[];}
  function aggregate(records: {payload: TimingSession}[],carId: string|null){
    const rows=records.flatMap(r=>summaries(r.payload).filter(s=>s.carId===carId&&s.included).map(s=>s.statistics));
    const result={sessions:rows.length,validLaps:0,recordEligibleLaps:0,bestLapMs:(null as number|null),averageLapMs:(null as number|null),measuredTimeMs:0,distanceM:0,distanceComplete:true,wins:0};
    for(const s of rows){for(const k of ['validLaps','recordEligibleLaps','measuredTimeMs','distanceM','wins'] as const)result[k]+=s[k];if(s.bestLapMs!==null)result.bestLapMs=result.bestLapMs===null?s.bestLapMs:Math.min(result.bestLapMs,s.bestLapMs);result.distanceComplete&&=s.distanceComplete;}
    result.averageLapMs=result.validLaps?result.measuredTimeMs/result.validLaps:null;return result;
  }
  export type { TimingSession, TimingParticipant, TimingLap };
  export { statistics, summaries, aggregate, requiresCorrection };

