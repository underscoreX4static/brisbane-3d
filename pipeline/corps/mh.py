import gzip,json,struct,numpy as np
import os
A=os.environ.get('ARA','ara3d-data/package/assets')+'/'      # npm pack ara3d-data, then tar xzf
def pack(f):
    b=gzip.open(A+f).read();n=struct.unpack('<I',b[4:8])[0];h=json.loads(b[8:8+n]);o=8+n
    if o%8:pass
    T={'Uint8Array':'u1','Uint16Array':'<u2','Uint32Array':'<u4','Float32Array':'<f4','Int16Array':'<i2'}
    tot=max(a['offset']+a['length']*int(np.dtype(T[a['type']]).itemsize) for a in h['arrays']);o=(8+n+3)//4*4
    return h['meta'],{a['name']:np.frombuffer(b,T[a['type']],a['length'],o+a['offset']).copy() for a in h['arrays']}
