// The window people see while Gaming Center installs or updates. It only shows what is going on: the installer does the work, and
// this looks at how much of the app has arrived.  window.exe <installer's process> <installer's temporary folder>
// <install folder> <size of the app in KB> <version> <new or update>
// It also closes the app before its files are replaced or removed:  window.exe close <the app's program> <seconds to wait first>
using System;
using System.Diagnostics;
using System.IO;
using System.Linq;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Threading;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Interop;
using System.Windows.Markup;
using System.Windows.Media;
using System.Windows.Media.Animation;
using System.Windows.Media.Imaging;

[assembly: AssemblyTitle("Gaming Center Setup")]
[assembly: AssemblyProduct("Gaming Center")]

static class Setup {
  const string App = "Gaming Center";
  [DllImport("user32.dll")] static extern bool AllowSetForegroundWindow(int pid);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern bool ShutdownBlockReasonCreate(IntPtr window, string why);

  [DllImport("kernel32.dll")] static extern bool GetProcessIoCounters(IntPtr process, [Out] ulong[] counters);

  static string temp, folder;
  static long size;
  static int installer;
  static bool update;
  // Written by one thread and read by the other.
  static volatile int stage; // 0 getting ready, 1 unpacking, 2 copying, 3 opening, 4 finished, 5 failed
  static double goal;

  static T Get<T>(Window w, string name) { return (T)w.FindName(name); }
  static Stream Part(string name) { return Assembly.GetExecutingAssembly().GetManifestResourceStream(name); }

  static long Bytes(string dir) {
    try { return new DirectoryInfo(dir).EnumerateFiles("*", SearchOption.AllDirectories).Sum(f => f.Length); }
    catch { return 0; } // files come and go while this looks
  }
  // What the installer has written so far. The sizes of its files say less, because each one gets its full size right away.
  static long Written() {
    var c = new ulong[6];
    try { using (var p = Process.GetProcessById(installer)) return GetProcessIoCounters(p.Handle, c) ? (long)c[4] : 0; } catch { return 0; }
  }
  static bool Running(int pid) {
    try { using (var p = Process.GetProcessById(pid)) return !p.HasExited; } catch { return false; }
  }
  static bool AppIsOpen() {
    var open = false;
    foreach (var p in Process.GetProcesses()) {
      try {
        if (p.MainWindowHandle != IntPtr.Zero && p.MainModule.FileName.StartsWith(folder + "\\", StringComparison.OrdinalIgnoreCase)) open = true;
      } catch { } // some programs can't be looked at
      p.Dispose();
    }
    return open;
  }
  static void Watch() {
    var ready = Path.Combine(temp, "ready");
    var unpacked = Path.Combine(temp, "7z-out");
    var began = Stopwatch.StartNew();
    var from = 0.0;
    var before = 0L;
    while (true) {
      if (File.Exists(ready)) break;
      if (!Running(installer)) { if (File.Exists(ready)) break; stage = 5; return; }
      if (Bytes(unpacked) == 0 && stage == 0) {
        before = Written();
        from = goal = 0.42 * (1 - Math.Exp(-began.Elapsed.TotalSeconds / 6)); // nothing to measure yet, so this goes by time
      } else {
        var part = Math.Min(1, (double)(Written() - before) / size);
        if (stage < 2 && part < 0.985 && Bytes(folder) < size / 50) { stage = 1; goal = from + (0.75 - from) * part; }
        else { stage = 2; goal = 0.75 + 0.22 * Math.Min(1, (double)Bytes(folder) / size); }
      }
      Thread.Sleep(150);
    }
    stage = 3;
    goal = 1;
    // The app may come to the front once it opens. This window stays until then, so there is never a gap.
    for (var i = 0; i < 60 && !AppIsOpen(); i++) { AllowSetForegroundWindow(-1); Thread.Sleep(200); }
    Thread.Sleep(350);
    stage = 4;
  }

  // Only the app's own program, in the folder it is installed in.
  static Process[] Open(string exe) {
    return Process.GetProcessesByName(Path.GetFileNameWithoutExtension(exe)).Where(p => {
      try { return string.Equals(p.MainModule.FileName, exe, StringComparison.OrdinalIgnoreCase); }
      catch { return false; } // already gone, or somebody else's
    }).ToArray();
  }
  static int CloseApp(string exe, int patience) {
    // During an update the app closes by itself and saves everything first.
    var began = Stopwatch.StartNew();
    while (began.Elapsed.TotalSeconds < patience && Open(exe).Length > 0) Thread.Sleep(100);
    for (var i = 0; i < 50; i++) {
      var left = Open(exe);
      if (left.Length == 0) return 0;
      if (i % 10 == 0) foreach (var p in left) try { p.Kill(); } catch { } // it may have just closed
      Thread.Sleep(100);
    }
    return 1;
  }

  static Geometry Arc(double part) {
    const double c = 86, r = 78.5;
    var end = 2 * Math.PI * Math.Min(0.9999, Math.Max(0.0005, part));
    var f = new PathFigure { StartPoint = new Point(c, c - r) };
    f.Segments.Add(new ArcSegment(new Point(c + r * Math.Sin(end), c - r * Math.Cos(end)), new Size(r, r), 0, part > 0.5, SweepDirection.Clockwise, true));
    return new PathGeometry(new[] { f });
  }
  static readonly Color[] Rarity = { Color.FromRgb(0x9a, 0xa7, 0xbd), Color.FromRgb(0x35, 0xc4, 0x86), Color.FromRgb(0x4a, 0x90, 0xff), Color.FromRgb(0xb9, 0x67, 0xff) };
  // Trading cards that float up behind the logo.
  static void Float(Canvas c, bool move) {
    var spots = new[] { 18.0, 402, 92, 330, 452, 48, 372 };
    for (var i = 0; i < spots.Length; i++) {
      var tone = Rarity[i % 4];
      var w = 44 + i % 3 * 9;
      var card = new Border {
        Width = w, Height = w * 1.4, CornerRadius = new CornerRadius(7), BorderThickness = new Thickness(2), Opacity = 0.34,
        BorderBrush = new SolidColorBrush(tone), RenderTransformOrigin = new Point(0.5, 0.5),
        Background = new LinearGradientBrush(Color.FromArgb(90, tone.R, tone.G, tone.B), Color.FromArgb(12, tone.R, tone.G, tone.B), 60),
      };
      var spin = new RotateTransform(i % 2 == 0 ? -12 : 14);
      card.RenderTransform = spin;
      Canvas.SetLeft(card, spots[i]);
      Canvas.SetTop(card, 60 + i * 47 % 250);
      c.Children.Add(card);
      if (!move) continue;
      var time = TimeSpan.FromSeconds(13 + i * 1.7);
      var up = new DoubleAnimation(400, -110, time) { RepeatBehavior = RepeatBehavior.Forever, BeginTime = TimeSpan.FromSeconds(-i * 5.3) };
      card.BeginAnimation(Canvas.TopProperty, up);
      spin.BeginAnimation(RotateTransform.AngleProperty, new DoubleAnimation(spin.Angle, -spin.Angle, TimeSpan.FromSeconds(5 + i)) { AutoReverse = true, RepeatBehavior = RepeatBehavior.Forever, EasingFunction = new SineEase { EasingMode = EasingMode.EaseInOut } });
    }
  }

  [STAThread]
  static int Main(string[] a) {
    int patience;
    if (a.Length == 3 && a[0] == "close" && int.TryParse(a[2], out patience)) return CloseApp(a[1], patience);
    if (a.Length != 6 || !int.TryParse(a[0], out installer) || !long.TryParse(a[3], out size) || size < 1) return 1;
    temp = a[1];
    folder = a[2].TrimEnd('\\');
    size *= 1024;
    update = a[5] == "update";
    var move = SystemParameters.ClientAreaAnimation;

    var app = new Application { ShutdownMode = ShutdownMode.OnMainWindowClose };
    Window w;
    using (var s = Part("window.xaml")) w = (Window)XamlReader.Load(s);
    var root = Get<Grid>(w, "Root");
    var ring = Get<System.Windows.Shapes.Path>(w, "Ring");
    var head = Get<TextBlock>(w, "Head");
    var status = Get<TextBlock>(w, "Status");
    var done = Get<Button>(w, "Done");
    var scale = Get<ScaleTransform>(w, "LogoScale");
    var clip = Get<Grid>(w, "Clip");
    var picture = BitmapFrame.Create(Part("logo.png"), BitmapCreateOptions.None, BitmapCacheOption.OnLoad);
    Get<Image>(w, "Logo").Source = picture;
    w.Icon = picture;
    w.Title = head.Text = update ? "Updating " + App : "Installing " + App;
    clip.Clip = new RectangleGeometry(new Rect(1, 1, 498, 378), 23, 23);
    Float(Get<Canvas>(w, "Cards"), move);
    ring.Data = Arc(0);

    w.MouseLeftButtonDown += (s, e) => { try { w.DragMove(); } catch { } };
    Get<Button>(w, "Mini").Click += (s, e) => w.WindowState = WindowState.Minimized;
    done.Click += (s, e) => w.Close();
    // Closing halfway would leave this without a window, not stop it, so that waits until it's over.
    w.Closing += (s, e) => { if (stage < 4) e.Cancel = true; };
    app.SessionEnding += (s, e) => { if (stage < 3) e.Cancel = true; };
    w.SourceInitialized += (s, e) => ShutdownBlockReasonCreate(new WindowInteropHelper(w).Handle, head.Text);

    double shown = 0;
    var last = -1;
    var clock = Stopwatch.StartNew();
    CompositionTarget.Rendering += (s, e) => {
      var dt = Math.Min(0.1, clock.Elapsed.TotalSeconds);
      clock.Restart();
      var now = stage;
      if (now != 5) shown += (goal - shown) * (1 - Math.Exp(-dt * (now >= 3 ? 9 : 4)));
      ring.Data = Arc(shown);
      if (now < 3) {
        var step = now == 0 ? "Getting ready" : now == 1 ? "Unpacking" : "Putting everything in place";
        status.Text = step + ", " + Math.Floor(shown * 100) + "%";
      }
      if (now == last) return;
      last = now;
      if (now == 3) {
        head.Text = update ? "Updated to " + a[4] : "Ready to play";
        status.Text = "Opening " + App;
        if (move) {
          var pop = new DoubleAnimation(1, 1.1, TimeSpan.FromSeconds(0.22)) { AutoReverse = true, EasingFunction = new QuadraticEase() };
          scale.BeginAnimation(ScaleTransform.ScaleXProperty, pop);
          scale.BeginAnimation(ScaleTransform.ScaleYProperty, pop);
        }
      }
      if (now == 4) {
        var fade = new DoubleAnimation(0, TimeSpan.FromSeconds(move ? 0.28 : 0.01));
        fade.Completed += (x, y) => w.Close();
        root.BeginAnimation(UIElement.OpacityProperty, fade);
      }
      if (now == 5) {
        head.Text = update ? "The update didn\u2019t finish" : "The installation didn\u2019t finish";
        status.Text = "Your progress is safe. Download the installer and try again.";
        ring.Stroke = new SolidColorBrush(Color.FromRgb(0xff, 0x7d, 0x8c));
        ring.Effect = null;
        done.Visibility = Visibility.Visible;
        done.Focus();
      }
    };
    w.Loaded += (s, e) => {
      root.BeginAnimation(UIElement.OpacityProperty, new DoubleAnimation(0, 1, TimeSpan.FromSeconds(move ? 0.3 : 0.01)));
      new Thread(Watch) { IsBackground = true }.Start();
      w.Activate();
    };
    return app.Run(w);
  }
}
