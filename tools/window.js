// Makes build/window.exe, the window shown while installing, from build/window.cs. It uses the C# compiler that comes with Windows.
const { execFileSync } = require('child_process'),
  path = require('path');
const net = path.join(process.env.WINDIR || 'C:\\Windows', 'Microsoft.NET', 'Framework64', 'v4.0.30319'),
  build = path.join(__dirname, '..', 'build');
execFileSync(
  path.join(net, 'csc.exe'),
  [
    '/nologo',
    '/target:winexe',
    '/platform:anycpu',
    '/optimize+',
    '/warnaserror+',
    '/codepage:65001',
    '/out:window.exe',
    '/win32icon:icon.ico',
    '/resource:window.xaml,window.xaml',
    '/resource:logo-512.png,logo.png',
    ...['WPF\\PresentationFramework', 'WPF\\PresentationCore', 'WPF\\WindowsBase', 'System.Xaml'].map(
      f => `/reference:${path.join(net, f)}.dll`,
    ),
    'window.cs',
  ],
  { cwd: build, stdio: 'inherit' },
);
console.log('install window ready');
