export const TICKET_BEEPER_ENABLED=import.meta.env.VITE_TICKET_BEEPER_ENABLED ==='true';

let audioContext = null;

function getTicketAudioContext(){
  if(!TICKET_BEEPER_ENABLED){
    return null;
  }
  if(!window.AudioContext){
    return null;
  }
  if(audioContext===null){
  audioContext=new window.AudioContext();
  }
  return audioContext;
}

export async function unlockTicketBeeper() {
  try {
    const context = getTicketAudioContext();

    if (context === null) {
      return false;
    }

    if (context.state === 'suspended') {
      await context.resume();
    }

    return context.state === 'running';
  } catch {
    return false;
  }
}

export function playTicketBeep(){
  try{
    const context=getTicketAudioContext();
    if(context===null || context.state!=='running'){
      return false;
    }
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type='sine';
    oscillator.frequency.value=600;
    gain.gain.value=0;
    oscillator.connect(gain);
    gain.connect(context.destination);
    const now = context.currentTime;

    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.08, now + 0.01);
    gain.gain.setValueAtTime(0.08, now + 0.14);
    gain.gain.linearRampToValueAtTime(0, now + 0.18);

    oscillator.onended = () => {
      oscillator.disconnect();
      gain.disconnect();
    };

    oscillator.start(now);
    oscillator.stop(now + 0.18);

return true;
  }catch{
    return false;
  }
}

export function playTicketBeepPair(){
  const beep=playTicketBeep();
  if(!beep){
    return ()=> {};
  }
  const timeoutId = window.setTimeout(() => {
  playTicketBeep();
}, 400);
return () => {
  window.clearTimeout(timeoutId);
};
}

export function getTicketBeeperDelay(waitingMs) {
  if (waitingMs >= 60_000) {
    return 1_500;
  }

  if (waitingMs >= 30_000) {
    return 3_000;
  }

  return 5_000;
}

