const { chromium } = require('playwright');
const { spawn } = require('child_process');
(async()=>{
  const [,,name,mode,fps='30']=process.argv;
  const browser=await chromium.launch();
  const html=__dirname+'/'+name+'.html';
  const W=1080, H=name.includes('9x16')?1920:1350;
  const page=await browser.newPage({viewport:{width:W,height:H},deviceScaleFactor:1});
  await page.goto('file://'+html); await page.waitForTimeout(300);
  if(mode==='stills'){
    for(const t of process.argv.slice(5).map(Number)){
      await page.evaluate(t=>render(t),t);
      await page.screenshot({path:`${__dirname}/../out/${name}_t${t}.png`});
    }
  } else {
    const dur=await page.evaluate(()=>DUR); const n=Math.round(dur*fps);
    const ff=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate',fps,'-i','-',
      '-c:v','libx264','-preset','slow','-crf','16','-pix_fmt','yuv420p','-profile:v','high','-movflags','+faststart','-an',
      `${__dirname}/../out/${name}.mp4`],{stdio:['pipe','inherit','inherit']});
    for(let i=0;i<n;i++){
      await page.evaluate(t=>render(t),i/fps);
      const buf=await page.screenshot({type:'png'});
      if(!ff.stdin.write(buf)) await new Promise(r=>ff.stdin.once('drain',r));
    }
    ff.stdin.end(); await new Promise(r=>ff.on('close',r));
  }
  await browser.close();
})();
