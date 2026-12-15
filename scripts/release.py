"""Pack a fixed Git revision and verify the same distribution after downloading a Release."""
import argparse
import hashlib
import json
import shutil
import subprocess
import tempfile
import urllib.request
import zipfile
from pathlib import Path, PurePosixPath
import re

ROOT = Path(__file__).resolve().parents[1]
REPOSITORY = 'boomkalakasha/mee-yao'

def git(*args):
    return subprocess.check_output(['git', *args], cwd=ROOT)

def files_at(revision):
    commit = git('rev-parse', '--verify', revision+'^{commit}').decode().strip()
    files = {}
    for item in git('ls-tree','-rz',commit).rstrip(b'\0').split(b'\0'):
        metadata, name = item.split(b'\t',1)
        mode, kind, oid = metadata.split()
        name = name.decode('utf8')
        if kind != b'blob' or mode not in (b'100644',b'100755') or PurePosixPath(name).is_absolute() or '..' in PurePosixPath(name).parts:
            raise ValueError('Unsupported source object: '+name)
        files[name] = git('cat-file','blob',oid.decode())
    return files

def digest(path):
    with path.open('rb') as handle:
        return hashlib.file_digest(handle,'sha256').hexdigest()

def names(version):
    return ('Mee-Yao.html','Mee-Yao-v'+version+'.zip',
            'Mee-Yao-Rooms-v'+version+'-linux-amd64.tar')

def write_archive(path, files, prefix):
    with zipfile.ZipFile(path,'w') as archive:
        for name, data in sorted(files.items()):
            info = zipfile.ZipInfo(prefix+name, (2020,1,1,0,0,0))
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            info.compress_type = zipfile.ZIP_DEFLATED
            archive.writestr(info,data)

def inspect_sources(out, files, version):
    html, package, _ = names(version)
    if (out/html).read_bytes() != files['index.html']:
        raise ValueError('The portable game differs from the source revision')
    prefix = 'Mee-Yao-v'+version+'/'
    with zipfile.ZipFile(out/package) as archive:
        actual=archive.namelist()
        if len(actual)!=len(files) or set(actual)!={prefix+k for k in files}:
            raise ValueError('Unexpected source package members')
        for name, data in files.items():
            if archive.read(prefix+name)!=data:
                raise ValueError('Source member does not match Git: '+name)

def pack(args,out,files,version):
    html, package, image = names(version)
    expected=[html,package]
    (out/html).write_bytes(files['index.html'])
    write_archive(out/package,files,'Mee-Yao-v'+version+'/')
    inspect_sources(out,files,version)
    if args.image:
        with tempfile.TemporaryDirectory(prefix='mee-yao-build-') as temp:
            context=Path(temp)
            for name,data in files.items():
                member=context/name
                member.parent.mkdir(parents=True,exist_ok=True)
                member.write_bytes(data)
            tag='mee-yao-rooms:'+version
            subprocess.run(['docker','build','--platform','linux/amd64','-t',tag,'.'],cwd=context,check=True)
            subprocess.run(['docker','save','--output',str(out/image),tag],check=True)
        expected.append(image)
    checksum=''.join(f'{digest(out/name)}  {name}\n' for name in expected)
    (out/'SHA256SUMS.txt').write_bytes(checksum.encode('ascii'))

def download(url,dest):
    request=urllib.request.Request(url,headers={'User-Agent':'Mee-Yao-Release-Verification'})
    with urllib.request.urlopen(request,timeout=90) as response, dest.open('wb') as write:
        shutil.copyfileobj(response,write)

def verify(args,out,files,version):
    tag='v'+version
    if git('rev-parse',tag+'^{commit}')!=git('rev-parse',args.revision+'^{commit}'):
        raise ValueError('Revision and release tag differ')
    base='https://github.com/'+REPOSITORY+'/releases/download/'+tag+'/'
    wanted=names(version)
    for name in (*wanted,'SHA256SUMS.txt'):
        download(base+name,out/name)
    listed={}
    for line in (out/'SHA256SUMS.txt').read_text('ascii').splitlines():
        match=re.fullmatch(r'([a-f0-9]{64})  (.+)',line)
        if not match or match[2] in listed or match[2] not in wanted:
            raise ValueError('Invalid or duplicate checksum entry')
        listed[match[2]]=match[1]
    if listed!={name:digest(out/name) for name in wanted}:
        raise ValueError('Downloaded release failed checksum verification')
    inspect_sources(out,files,version)

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('operation',choices=['pack','verify'])
    p.add_argument('--revision',default='HEAD')
    p.add_argument('--out',type=Path,required=True)
    p.add_argument('--image',action='store_true',help='Build the Linux room image for a full release')
    args=p.parse_args()
    out=args.out.resolve()
    if out==ROOT or ROOT in out.parents:
        p.error('Choose an output directory outside the working tree')
    out.mkdir(parents=True,exist_ok=True)
    if any(out.iterdir()):
        p.error('Use a fresh empty output directory')
    files=files_at(args.revision)
    version=json.loads(files['package.json'])['version']
    if not re.fullmatch(r'(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)',version):
        p.error('Expected a stable SemVer')
    if args.operation=='pack': pack(args,out,files,version)
    else: verify(args,out,files,version)
    print((out/'SHA256SUMS.txt').read_text('ascii'),end='')

if __name__=='__main__':
    main()
