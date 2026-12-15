import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {Script} from 'node:vm';

test('offline export embeds the art and fonts and includes a self-contained game',()=>{
  const tmp=mkdtempSync(join(tmpdir(),'slipshift-'));
  try{
    const file=join(tmp,'Slipshift.html');
    const script=fileURLToPath(new URL('../tools/standalone.mjs',import.meta.url));
    execFileSync(process.execPath,[script,file]);
    const html=readFileSync(file,'utf8');
    assert.ok((html.match(/data:image\/png;base64,/g)||[]).length>=6);
    assert.ok((html.match(/data:font\/ttf;base64,/g)||[]).length>=2);
    assert.ok(html.includes('Crown Run'));
    assert.ok(html.includes('id="font-license"'));
    const body=html.replace(/data:[\w+./-]+;base64,[A-Za-z0-9+/=]+/g,'embedded');
    assert.doesNotMatch(body,/<script [^>]*src=|type="module"|rel="stylesheet"|art\//);
    assert.doesNotMatch(body,/<img [^>]*src="(?!embedded)/);
    const source=html.split('<script>')[1].split('</script>')[0];
    new Script(source);
    for(const scene of ['bay','mesa','city','frost']){
      assert.ok(source.includes('"'+scene+'":"data:image/png;base64,'));
    }
  }finally{
    rmSync(tmp,{recursive:true,force:true});
  }
});
