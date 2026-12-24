# Gives the original classes in a jar their new package name, so the Java sources can be compiled against them.
import struct,sys,zipfile
src,dst,old,new=sys.argv[1:]
old,new=old.encode(),new.encode()
SIZE={3:4,4:4,5:8,6:8,7:2,8:2,9:4,10:4,11:4,12:4,15:3,16:2,17:4,18:4,19:2,20:2}
def renamed(b):
    n=struct.unpack('>H',b[8:10])[0]; out=[b[:10]]; p=10; i=1
    while i<n:
        tag=b[p]
        if tag==1:
            end=p+3+struct.unpack('>H',b[p+1:p+3])[0]; s=b[p+3:end].replace(old,new)
            out.append(b'\1'+struct.pack('>H',len(s))+s); p=end
        else:
            end=p+1+SIZE[tag]; out.append(b[p:end]); p=end
        i+=2 if tag in (5,6) else 1
    return b''.join(out)+b[p:]
with zipfile.ZipFile(src) as a,zipfile.ZipFile(dst,'w',zipfile.ZIP_DEFLATED) as z:
    for name in a.namelist():
        b=a.read(name)
        z.writestr(name.replace(old.decode(),new.decode()),renamed(b) if name.endswith('.class') else b)
