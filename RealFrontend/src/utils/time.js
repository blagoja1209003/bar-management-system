export function calculateElapsedMinutes(startedAt, currentTime=Date.now()){
  if (!startedAt){
    return null;
  }
  const startedAtMs=new Date(startedAt).getTime();
  if(Number.isNaN(startedAtMs)){
    return null;
  }

  const elapsedMin=Math.floor((currentTime-startedAtMs)/60_000);
  return Math.max(0, elapsedMin);
  

}