import {test,expect,vi} from 'vitest';
import {readTheme,setTheme,themeKey} from './theme.js';
test('theme defaults to dark and persists independently of practice settings',()=>{
 const meta={content:''},doc={documentElement:{dataset:{}},querySelector:()=>meta},storage={setItem:vi.fn()};
 expect(readTheme(doc.documentElement)).toBe('dark');
 expect(setTheme('light',{doc,storage})).toBe('light');expect(readTheme(doc.documentElement)).toBe('light');
 expect(meta.content).toBe('#faf9f6');expect(storage.setItem).toHaveBeenCalledWith(themeKey,'light');
 expect(setTheme('invalid',{doc,storage})).toBe('dark');expect(meta.content).toBe('#111214');
});
test('theme remains usable when storage is blocked',()=>{
 const doc={documentElement:{dataset:{}},querySelector:()=>null},storage={setItem(){throw Error('blocked')}};
 expect(setTheme('light',{doc,storage})).toBe('light');
 expect(readTheme(doc.documentElement)).toBe('light');
});
