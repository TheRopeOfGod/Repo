"""Loopback-only local game launcher. Requires Python 3.8 or newer."""
import os
import webbrowser
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from threading import Timer

root=Path(__file__).resolve().parent/'dist'
class LocalGame(SimpleHTTPRequestHandler):
    extensions_map={**SimpleHTTPRequestHandler.extensions_map,
       '.webp':'image/webp','.js':'text/javascript','.woff2':'font/woff2',
       '.mp3':'audio/mpeg','.json':'application/json'}
    def __init__(self,*args,**kw):
        super().__init__(*args,directory=str(root),**kw)
    def list_directory(self,path):
        self.send_error(404)
    def log_message(self,fmt,*args):
        if str(args[1]) not in ('200','304','206'):
            print(fmt%args)

if __name__=='__main__':
    if not (root/'index.html').exists():
        raise SystemExit('Extract the whole ZIP before running Play.')
    for port in range(8466,8500):
        try:
            httpd=ThreadingHTTPServer(('127.0.0.1',port),LocalGame)
            break
        except OSError:
            continue
    else:
        raise SystemExit('Could not open a local port.')
    url='http://127.0.0.1:%d/'%port
    print('The Night of Kufa    '+url+'\nKeep this window open while playing. Press Ctrl+C to stop.',flush=True)
    if not os.getenv('KUFA_TEST'):
        Timer(.5,webbrowser.open,args=[url]).start()
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        httpd.server_close()
