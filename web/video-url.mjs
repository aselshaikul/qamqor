export function parseVideoURL(value){
 let url;try{url=new URL(value.trim())}catch{throw Error('Толық HTTPS сілтемесін енгізіңіз.')}
 if(url.protocol!=='https:'||url.username||url.password)throw Error('Логинсіз және құпиясөзсіз HTTPS сілтемесін пайдаланыңыз.');
 const host=url.hostname.toLowerCase();
 if(host==='youtu.be'||host==='youtube.com'||host.endsWith('.youtube.com'))throw Error('Бұл YouTube бетінің сілтемесі. Мұнда тікелей MP4/WebM бейне сілтемесі қажет. YouTube бейнесін сайт ішіне қоспаймыз.');
 if(!host.includes('.')||host.endsWith('.local')||host.endsWith('.internal')||host.endsWith('.localhost')||/^\d+(\.\d+){3}$/.test(host)||host.includes(':'))throw Error('Интернеттегі ашық бейнефайл сілтемесін пайдаланыңыз.');
 if(!/\.(mp4|webm)$/i.test(url.pathname))throw Error('Бұл бейнефайлдың тікелей сілтемесіне ұқсамайды. MP4 немесе WebM файлына аяқталатын сілтемені енгізіңіз.');
 url.hash='';return url.href;
}
