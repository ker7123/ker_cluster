import base64,re
s=open('layout.svg',encoding='utf-8').read()
s=s[s.index('<svg'):]
s=re.sub(r'_x3(\d)_',r'\1',s); s=s.replace('_x5F_','_')
ren={'id="panel_main_1_"':'id="panel_main"','id="needle_plate_1_"':'id="needle_plate"',
     'id="bonus_value_1_"':'id="bonus_num"','id="bonus_value"':'id="bonus_labels"','id="value"':'id="bonus_text"',
     'id="acc_set_value_1_"':'id="acc_set_grp"','id="hp_value"':'id="hp_labels"','id="tq_value"':'id="tq_labels"'}
for a,b in ren.items(): s=s.replace(a,b)
s=s.replace('''font-family="'SairaExpanded-Black'"''','font-family="SE" font-weight="900"')
s=s.replace('''font-family="'SairaExpanded-ExtraBold'"''','font-family="SE" font-weight="800"')
# band_bg stray stroke (user will remove)
s=s.replace('fill="#262D44" stroke="#E6E6E6" stroke-linecap="round" stroke-linejoin="round"','fill="#262D44"')
s=re.sub(r'<svg[^>]*>','<svg id="cl" viewBox="0 0 1920 720" xmlns="http://www.w3.org/2000/svg">',s,1)
css=''
for w,n in [('Bold',700),('ExtraBold',800),('Black',900)]:
    b=base64.b64encode(open(f'fonts/se-{w}.woff2','rb').read()).decode()
    css+=f"@font-face{{font-family:'SE';src:url(data:font/woff2;base64,{b}) format('woff2');font-weight:{n}}}\n"
t=open('template.html',encoding='utf-8').read().replace('%%FONTS%%',css).replace('%%SVG%%',s)
open('preview.html','w',encoding='utf-8').write(t)
print(len(t))
