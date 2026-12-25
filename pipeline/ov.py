import sys,os,json,re,urllib.request,urllib.parse
from concurrent.futures import ThreadPoolExecutor
import pyarrow.parquet as pq, pyarrow.fs as fs, pyarrow as pa
from shapely import wkb
REL='2026-12-16.0'; W,S,E,N=map(float,os.environ.get('BBOX','153.0210,-27.4790,153.0400,-27.4610').split(','))
os.makedirs('data',exist_ok=True); theme,typ=sys.argv[1].split('/')
s3=fs.S3FileSystem(anonymous=True,region='us-west-2',proxy_options=os.environ.get('HTTPS_PROXY'))
base=f'overturemaps-us-west-2/release/{REL}/theme={theme}/type={typ}/'
files=[f for f in s3.get_file_info(fs.FileSelector(base)) if f.path.endswith('.parquet')]
def foot(f):
    p=pq.ParquetFile(s3.open_input_file(f.path)); m=p.metadata; hit=[]
    idx={m.schema.column(i).path:i for i in range(m.num_columns)}
    for g in range(m.num_row_groups):
        r=m.row_group(g); q=lambda k:r.column(idx['bbox.'+k]).statistics
        if q('xmin').min<=E and q('xmax').max>=W and q('ymin').min<=N and q('ymax').max>=S: hit.append(g)
    return f.path,hit
with ThreadPoolExecutor(12) as ex: hits=[h for h in ex.map(foot,files) if h[1]]
print(typ,len(files),'files; hits',sum(len(h[1]) for h in hits),flush=True)
import pyarrow.compute as pc
out=[]
def rd(a):
    p=pq.ParquetFile(s3.open_input_file(a[0])); t=p.read_row_group(a[1]); b=t['bbox'].combine_chunks()
    k=[pc.struct_field(b,x) for x in('xmin','xmax','ymin','ymax')]
    return t.filter(pc.and_(pc.and_(pc.less_equal(k[0],E),pc.greater_equal(k[1],W)),pc.and_(pc.less_equal(k[2],N),pc.greater_equal(k[3],S)))).to_pylist()
with ThreadPoolExecutor(4) as ex:
    for rows in ex.map(rd,[(p,g) for p,gs in hits for g in gs]):
        for r in rows:
            r['geometry']=wkb.loads(r['geometry']).__geo_interface__; r.pop('bbox'); out.append(r)
json.dump(out,open(f'data/{typ}.json','w'),default=str); print(typ,len(out))
