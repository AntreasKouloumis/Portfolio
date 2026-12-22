// Portfolio Admin: shows the texts of the home page and footer of antreaskouloumis.com and every project with its text, pictures and videos,
// and saves changes to the files the site is built from. portfolio.mjs does the reading and writing.
// Builds with the C# compiler that ships with Windows: run build.bat.

using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.IO;
using System.Linq;
using System.Net.Sockets;
using System.Runtime.InteropServices;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Web.Script.Serialization;
using System.Windows.Forms;

namespace PortfolioAdmin
{
    static class Program
    {
        public const string Name = "Portfolio Admin";
        static Mutex mutex;

        [STAThread]
        static void Main(string[] args)
        {
            Native.DpiAware();
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            Look.Load(LaunchWickTheme());
            UI.Tips = new ToolTip { ShowAlways = true, InitialDelay = 300, ReshowDelay = 100 };

            bool created;
            mutex = new Mutex(true, "Local\\PortfolioAdmin", out created);
            if (!created) { UI.Say(null, "Portfolio Admin is already open."); return; }

            string root = FindRoot(Path.GetDirectoryName(Application.ExecutablePath));
            if (root == null) { UI.Say(null, "Portfolio Admin has to stay in the Admin folder of the Portfolio project."); return; }
            Files.Root = root;
            Application.Run(new MainWindow());
            GC.KeepAlive(mutex);
        }

        static string FindRoot(string dir)
        {
            for (; dir != null; dir = Path.GetDirectoryName(dir))
                if (File.Exists(Path.Combine(dir, "src", "data", "site.json"))) return dir;
            return null;
        }

        // The theme picked in LaunchWick, so the two apps match
        static string LaunchWickTheme()
        {
            try
            {
                string file = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "LaunchWick", "state.json");
                Dictionary<string, object> d = new JavaScriptSerializer().Deserialize<Dictionary<string, object>>(File.ReadAllText(file));
                return d["theme"] as string;
            }
            catch { return null; }
        }
    }

    // ---------- data ----------

    class Reference { public string name = "", title = "", linkedin = ""; }
    class Download { public string label = "", href = ""; }
    class Highlight { public string name = "", role = "", challenge = "", solution = "", impact = ""; }

    // One project, with the field names portfolio.mjs uses
    class Project
    {
        public string id = "", folder = "", hash = "", title = "", tagline = "", suite = "", company = "", role = "", start = "", end = "", youtube = "", body = "";
        public bool draft;
        public List<string> clients = new List<string>(), stack = new List<string>(), gallery = new List<string>();
        public Reference reference = new Reference();
        public List<Download> downloads = new List<Download>();
        public List<Highlight> highlights = new List<Highlight>();
        public string thumb = "", still = "", video = "", poster = "";
        public string key;

        [ScriptIgnore] public string Saved;
        [ScriptIgnore] public bool Dirty;
        [ScriptIgnore] public bool FromFolder { get { return folder != ""; } }
        [ScriptIgnore] public string Picture { get { return thumb != "" ? thumb : poster != "" ? poster : still != "" ? still : gallery.FirstOrDefault() ?? ""; } }
        public void Touch() { Dirty = Files.Json.Serialize(this) != Saved; }
    }

    class Stat { public string number = "", label = ""; public int from; }
    class SiteLink { public string label = "", url = ""; }

    // The home page and the footer, with the field names portfolio.mjs uses
    class Home
    {
        public string hash = "", name = "", title = "", sentence = "", intro = "", showreel = "", workHeading = "", footerHeading = "", location = "", workAuth = "", email = "", phone = "", whatsapp = "", video = "", poster = "";
        public List<Stat> stats = new List<Stat>();
        public List<SiteLink> links = new List<SiteLink>();

        [ScriptIgnore] public string Saved;
        [ScriptIgnore] public bool Dirty;
        public void Touch() { Dirty = Files.Json.Serialize(this) != Saved; }
    }

    class Contents
    {
        public Home home = new Home();
        public List<Project> projects = new List<Project>();
        public List<string> companies = new List<string>(), clients = new List<string>(), suites = new List<string>(), problems = new List<string>();
    }

    static class Files
    {
        public static string Root;
        public static readonly JavaScriptSerializer Json = new JavaScriptSerializer { MaxJsonLength = int.MaxValue };

        class Answer<T> { public bool ok; public string error; public T result; }
        class SaveResult { public Dictionary<string, string> ids; }

        static T Run<T>(string command, object input)
        {
            ProcessStartInfo info = new ProcessStartInfo("node", "\"" + Path.Combine(Root, "Admin", "portfolio.mjs") + "\" " + command)
            {
                WorkingDirectory = Root, UseShellExecute = false, CreateNoWindow = true,
                RedirectStandardInput = true, RedirectStandardOutput = true, RedirectStandardError = true,
                StandardOutputEncoding = Encoding.UTF8, StandardErrorEncoding = Encoding.UTF8
            };
            Process p;
            try { p = Process.Start(info); }
            catch { throw new Exception("Node.js was not found. The site needs it too: install it from nodejs.org."); }
            using (p)
            {
                StringBuilder errors = new StringBuilder();
                p.ErrorDataReceived += (s, e) => { if (e.Data != null) errors.AppendLine(e.Data); };
                p.BeginErrorReadLine();
                byte[] bytes = Encoding.UTF8.GetBytes(input == null ? "" : Json.Serialize(input));
                try { p.StandardInput.BaseStream.Write(bytes, 0, bytes.Length); p.StandardInput.BaseStream.Flush(); p.StandardInput.Close(); } catch (IOException) { }
                string text = p.StandardOutput.ReadToEnd();
                p.WaitForExit();
                if (text == "")
                {
                    if (errors.ToString().Contains("ERR_MODULE_NOT_FOUND")) throw new Exception("The site's packages are missing. Press Run for Portfolio in LaunchWick once, then try again.");
                    throw new Exception("portfolio.mjs stopped: " + errors.ToString().Trim());
                }
                Answer<T> a = Json.Deserialize<Answer<T>>(text);
                if (!a.ok) throw new Exception(a.error);
                return a.result;
            }
        }

        public static Contents Load()
        {
            Contents c = Run<Contents>("load", null);
            c.home.Saved = Json.Serialize(c.home);
            foreach (Project p in c.projects) { p.key = p.id; p.Saved = Json.Serialize(p); }
            return c;
        }

        // Returns the address of each saved project by its key
        public static Dictionary<string, string> Save(List<Project> changed, List<string> order, Home home)
        {
            return Run<SaveResult>("save", new { projects = changed, order = order, home = home }).ids;
        }

        public static Dictionary<string, string> Thumbs(IEnumerable<string> files)
        {
            return Run<Dictionary<string, string>>("thumbs", new { files = files.ToArray() });
        }
    }

    // Small previews, made in the background and kept while the app runs
    static class Previews
    {
        static readonly Dictionary<string, Image> ready = new Dictionary<string, Image>(StringComparer.OrdinalIgnoreCase);
        static readonly HashSet<string> asked = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        public static Control Window;
        public static event Action Changed;

        public static Image Of(string file)
        {
            Image i;
            return file != "" && ready.TryGetValue(file, out i) ? i : null;
        }

        // A saved picture can get the name another one had
        public static void Forget() { ready.Clear(); asked.Clear(); }

        public static void Want(IEnumerable<string> files)
        {
            string[] missing = files.Where(f => f != "" && !f.EndsWith(".mp4", StringComparison.OrdinalIgnoreCase) && asked.Add(f)).ToArray();
            if (missing.Length == 0) return;
            ThreadPool.QueueUserWorkItem(delegate
            {
                Dictionary<string, Image> made = new Dictionary<string, Image>();
                try
                {
                    foreach (KeyValuePair<string, string> t in Files.Thumbs(missing))
                        if (t.Value != "") using (MemoryStream m = new MemoryStream(File.ReadAllBytes(t.Value))) using (Image i = Image.FromStream(m)) made[t.Key] = new Bitmap(i);
                }
                catch { }
                try
                {
                    Window.BeginInvoke(new Action(delegate
                    {
                        foreach (KeyValuePair<string, Image> t in made) ready[t.Key] = t.Value;
                        if (Changed != null) Changed();
                    }));
                }
                catch (InvalidOperationException) { }
            });
        }
    }

    // A still from a video, made by Windows the way File Explorer does it
    static class VideoFrame
    {
        [ComImport, Guid("bcc18b79-ba16-442f-80c4-8a59c30c463b"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
        interface IShellItemImageFactory { [PreserveSig] int GetImage(Size size, int flags, out IntPtr bitmap); }
        [DllImport("shell32.dll", CharSet = CharSet.Unicode, PreserveSig = false)]
        static extern void SHCreateItemFromParsingName(string path, IntPtr context, [In] ref Guid id, [MarshalAs(UnmanagedType.Interface)] out IShellItemImageFactory item);
        [DllImport("gdi32.dll")] static extern bool DeleteObject(IntPtr o);

        // The path of a PNG in the temp folder, or "" when Windows cannot read the video
        public static string Of(string video)
        {
            try
            {
                Guid id = typeof(IShellItemImageFactory).GUID;
                IShellItemImageFactory item;
                SHCreateItemFromParsingName(video, IntPtr.Zero, ref id, out item);
                IntPtr handle;
                if (item.GetImage(new Size(1920, 1080), 0x8 | 0x1, out handle) != 0) return ""; // a thumbnail only, never the file icon
                try
                {
                    string dir = Path.Combine(Path.GetTempPath(), "PortfolioAdmin");
                    Directory.CreateDirectory(dir);
                    string png = Path.Combine(dir, "poster-" + Guid.NewGuid().ToString("N") + ".png");
                    using (Bitmap b = Image.FromHbitmap(handle)) b.Save(png, ImageFormat.Png);
                    return png;
                }
                finally { DeleteObject(handle); }
            }
            catch { return ""; }
        }
    }

    // ---------- controls ----------

    class Emblem : Control
    {
        static readonly Image picture = LoadPicture();
        static Image LoadPicture() { using (Stream s = typeof(Emblem).Assembly.GetManifestResourceStream("icon.png")) return s == null ? null : new Bitmap(s); }

        public Emblem(bool unused, int size)
        {
            SetStyle(ControlStyles.UserPaint | ControlStyles.AllPaintingInWmPaint | ControlStyles.OptimizedDoubleBuffer, true);
            SetStyle(ControlStyles.Selectable, false);
            Size = new Size(Look.S(size), Look.S(size));
        }

        protected override void OnPaint(PaintEventArgs e)
        {
            e.Graphics.Clear(Parent != null ? Parent.BackColor : Look.Paper);
            e.Graphics.InterpolationMode = InterpolationMode.HighQualityBicubic;
            e.Graphics.PixelOffsetMode = PixelOffsetMode.HighQuality;
            if (picture != null) e.Graphics.DrawImage(picture, ClientRectangle);
        }
    }

    // A text box of several lines that grows with its text
    class TextArea : TextBox
    {
        readonly int least;
        public event Action Grown;

        public TextArea(int lines)
        {
            Multiline = true;
            WordWrap = true;
            AcceptsReturn = true;
            least = lines;
            Font = Look.Body;
        }

        public void Measure(int width)
        {
            string t = Text.EndsWith("\n") || Text == "" ? Text + " " : Text;
            int text = TextRenderer.MeasureText(t, Font, new Size(width - Look.S(4), int.MaxValue), TextFormatFlags.WordBreak | TextFormatFlags.TextBoxControl | TextFormatFlags.NoPrefix | TextFormatFlags.NoPadding).Height;
            int height = Math.Max(least * Font.Height, text) + Look.S(6);
            if (Parent == null || Parent.Height == height + Look.S(10)) return;
            Parent.Height = height + Look.S(10);
            if (Grown != null) Grown();
        }

        protected override void OnTextChanged(EventArgs e) { base.OnTextChanged(e); if (IsHandleCreated) Measure(Width); }

        // Everything fits, so the wheel scrolls the page
        protected override void WndProc(ref Message m)
        {
            if (m.Msg == 0x20A)
            {
                for (Control c = Parent; c != null; c = c.Parent)
                {
                    ScrollHost h = c as ScrollHost;
                    if (h == null) continue;
                    h.Roll((short)((long)m.WParam >> 16));
                    return;
                }
            }
            base.WndProc(ref m);
        }
    }

    // The page on the right. It scrolls to a field you tab to, and stays put for one that is already in view.
    class ScrollHost : Panel
    {
        public ScrollHost() { AutoScroll = true; DoubleBuffered = true; BackColor = Look.Paper; Draw.Scrollbars(this); }

        public void Roll(int delta) { AutoScrollPosition = new Point(0, -AutoScrollPosition.Y - delta); }

        protected override Point ScrollToControl(Control c)
        {
            Rectangle r = RectangleToClient(c.RectangleToScreen(c.ClientRectangle));
            return r.Bottom > Look.S(20) && r.Top < ClientSize.Height - Look.S(20) ? DisplayRectangle.Location : base.ScrollToControl(c);
        }
    }

    // A rounded card with a heading and fields under each other
    class Section : Panel
    {
        class Item { public Control Label, Control; public int Column, Columns, Gap; }
        readonly List<Item> items = new List<Item>();
        readonly Label heading;
        readonly FlowLayoutPanel tools = UI.Strip(FlowDirection.LeftToRight);
        public event Action Resized;

        public Section(string title, int width)
        {
            SetStyle(ControlStyles.UserPaint | ControlStyles.AllPaintingInWmPaint | ControlStyles.OptimizedDoubleBuffer | ControlStyles.ResizeRedraw, true);
            BackColor = Look.Paper2;
            Width = width;
            Margin = Look.P(0, 0, 0, 14);
            heading = UI.Text(title, Look.Bold, Look.Ink);
            heading.UseMnemonic = false;
            heading.Location = new Point(Look.S(13), Look.S(14));
            Controls.Add(heading);
            Controls.Add(tools);
        }

        public string Title { set { heading.Text = value; } }
        int Edge { get { return Look.S(16); } }
        public int Inside { get { return Width - Edge * 2; } }
        int ColumnWidth(int columns) { return (Inside - Look.S(16) * (columns - 1)) / columns; }

        public void Tool(string glyph, string tip, bool enabled, Action click)
        {
            Button b = UI.IconButton(glyph, tip);
            b.BackColor = Look.Paper2;
            b.FlatAppearance.BorderColor = Look.Paper2;
            b.AccessibleName = tip;
            b.TabStop = true;
            b.Enabled = enabled;
            b.Click += delegate { click(); };
            tools.Controls.Add(b);
        }

        // A field with its name above it, in one or more of the equal columns of a row
        public T Field<T>(string name, T control, int column = 0, int columns = 1, int span = 1) where T : Control
        {
            Label l = null;
            if (name != null)
            {
                l = UI.Text(name, Look.Small, Look.Muted);
                l.UseMnemonic = false;
                Controls.Add(l);
            }
            control.Width = ColumnWidth(columns) * span + Look.S(16) * (span - 1);
            Controls.Add(control);
            items.Add(new Item { Label = l, Control = control, Column = column, Columns = columns, Gap = 12 });
            return control;
        }

        public TextBox Text1(string name, string value, Action<string> set, int column = 0, int columns = 1, string hint = null, IEnumerable<string> suggest = null, int span = 1)
        {
            TextBox t = new TextBox { Text = value, AccessibleName = name };
            if (hint != null) Draw.Placeholder(t, hint);
            if (suggest != null)
            {
                t.AutoCompleteCustomSource.AddRange(suggest.ToArray());
                t.AutoCompleteSource = AutoCompleteSource.CustomSource;
                t.AutoCompleteMode = AutoCompleteMode.SuggestAppend;
            }
            t.TextChanged += delegate { set(t.Text); };
            Field(name, new Frame(t, 10, Look.InputHeight, true), column, columns, span);
            return t;
        }

        public TextArea Text2(string name, string value, int lines, Action<string> set)
        {
            TextArea t = new TextArea(lines) { AccessibleName = name };
            t.Text = Regex.Replace(value, "\r?\n", "\r\n");
            Frame f = Field(name, new Frame(t, 10, Look.S(40), false));
            f.Cursor = Cursors.IBeam;
            t.Measure(f.Width - Look.S(16));
            t.TextChanged += delegate { set(t.Text.Replace("\r\n", "\n")); };
            t.Grown += delegate { Flow(); };
            return t;
        }

        public void Note(string text)
        {
            Label l = UI.Text(text, Look.Body, Look.Muted);
            l.MaximumSize = new Size(Inside, 0);
            Controls.Add(l);
            items.Add(new Item { Control = l, Columns = 1, Gap = 6 });
        }

        public void Flow()
        {
            int y = heading.Bottom + Look.S(2), row = 0, before = Height;
            tools.Location = new Point(Width - Look.S(10) - tools.PreferredSize.Width, Look.S(9));
            foreach (Item i in items)
            {
                if (i.Column == 0) { y += row; row = 0; }
                int x = Edge + i.Column * (ColumnWidth(i.Columns) + Look.S(16)), top = y + Look.S(i.Gap);
                if (i.Label != null) { i.Label.Location = new Point(x - Look.S(3), top); top += i.Label.PreferredSize.Height + Look.S(5); }
                bool text = i.Control is Label;
                i.Control.Location = new Point(text ? x - Look.S(3) : x, top);
                row = Math.Max(row, top + (text ? i.Control.PreferredSize.Height : i.Control.Height) - y);
            }
            Height = y + row + Look.S(18);
            if (Height != before && Resized != null) Resized();
        }

        protected override void OnPaint(PaintEventArgs e)
        {
            e.Graphics.Clear(Parent != null ? Parent.BackColor : Look.Paper);
            Draw.Box(e.Graphics, ClientRectangle, 8, Look.Paper2, Look.Line);
        }
    }

    // One picture or video: click to choose a file, drop a file on it, or take it away with the cross
    class Tile : Control
    {
        public string File = "", Poster = "", Empty = "Add", Badge;
        public string Source { get { return Video ? Poster : File; } } // the picture that stands for the file
        public Image Shown;
        public bool Many, Video;
        public Action<string[]> Picked;
        public Action Removed;
        public Action<int> Moved;      // gallery: one step back or on
        public Action<Tile> Dropped;   // gallery: another tile was dropped here
        bool hover, over;
        Point pressed;

        public Tile(int width)
        {
            SetStyle(ControlStyles.UserPaint | ControlStyles.AllPaintingInWmPaint | ControlStyles.OptimizedDoubleBuffer | ControlStyles.Selectable, true);
            Size = new Size(width, width * 9 / 16);
            AllowDrop = true;
            Cursor = Cursors.Hand;
            Margin = Padding.Empty;
            AccessibleRole = AccessibleRole.PushButton;
        }

        Rectangle Cross { get { return new Rectangle(Width - Look.S(28), Look.S(4), Look.S(24), Look.S(24)); } }
        bool CanRemove { get { return File != "" && Removed != null; } }

        protected override void OnMouseEnter(EventArgs e) { hover = true; Invalidate(); base.OnMouseEnter(e); }
        protected override void OnMouseLeave(EventArgs e) { hover = false; Invalidate(); base.OnMouseLeave(e); }
        protected override void OnGotFocus(EventArgs e) { Invalidate(); base.OnGotFocus(e); }
        protected override void OnLostFocus(EventArgs e) { Invalidate(); base.OnLostFocus(e); }
        protected override void OnMouseDown(MouseEventArgs e) { Focus(); pressed = e.Location; base.OnMouseDown(e); }

        protected override void OnMouseMove(MouseEventArgs e)
        {
            base.OnMouseMove(e);
            if (e.Button != MouseButtons.Left || Dropped == null || File == "") return;
            if (Math.Abs(e.X - pressed.X) + Math.Abs(e.Y - pressed.Y) > Look.S(6)) { hover = false; DoDragDrop(this, DragDropEffects.Move); }
        }

        protected override void OnMouseUp(MouseEventArgs e)
        {
            base.OnMouseUp(e);
            if (e.Button != MouseButtons.Left || !ClientRectangle.Contains(e.Location)) return;
            if (CanRemove && Cross.Contains(e.Location)) Removed();
            else Browse();
        }

        protected override bool IsInputKey(Keys k) { return k == Keys.Left || k == Keys.Right || base.IsInputKey(k); }

        protected override void OnKeyDown(KeyEventArgs e)
        {
            base.OnKeyDown(e);
            if (e.KeyCode == Keys.Enter || e.KeyCode == Keys.Space) { e.Handled = true; Browse(); }
            else if (e.KeyCode == Keys.Delete && CanRemove) { e.Handled = true; Removed(); }
            else if ((e.KeyCode == Keys.Left || e.KeyCode == Keys.Right) && Moved != null && File != "") { e.Handled = true; Moved(e.KeyCode == Keys.Left ? -1 : 1); }
        }

        void Browse()
        {
            // A gallery picture opens; every other tile asks for a file
            if (Dropped != null && File != "") { try { Process.Start(File); } catch { } return; }
            using (OpenFileDialog d = new OpenFileDialog { Multiselect = Many, Filter = Video ? "Videos (mp4)|*.mp4" : "Pictures|*.png;*.jpg;*.jpeg;*.webp;*.gif;*.avif" })
                if (d.ShowDialog(FindForm()) == DialogResult.OK) Picked(d.FileNames);
        }

        string[] Usable(IDataObject data)
        {
            string[] files = data.GetData(DataFormats.FileDrop) as string[] ?? new string[0];
            return files.Where(f => Regex.IsMatch(f, Video ? "\\.mp4$" : "\\.(png|jpe?g|webp|gif|avif)$", RegexOptions.IgnoreCase)).ToArray();
        }

        protected override void OnDragEnter(DragEventArgs e)
        {
            Tile other = e.Data.GetData(typeof(Tile)) as Tile;
            e.Effect = other != null ? (Dropped != null && other != this ? DragDropEffects.Move : DragDropEffects.None) : Picked != null && Usable(e.Data).Length > 0 ? DragDropEffects.Copy : DragDropEffects.None;
            over = e.Effect != DragDropEffects.None;
            Invalidate();
        }
        protected override void OnDragLeave(EventArgs e) { over = false; Invalidate(); }
        protected override void OnDragDrop(DragEventArgs e)
        {
            over = false;
            Invalidate();
            Tile other = e.Data.GetData(typeof(Tile)) as Tile;
            string[] files = other == null ? Usable(e.Data) : null;
            // After the drop has ended, because both rebuild the page this tile is on
            if (other != null) { if (Dropped != null && other != this) BeginInvoke(new Action(() => Dropped(other))); }
            else if (files.Length > 0) BeginInvoke(new Action(() => Picked(Many ? files : new[] { files[0] })));
        }

        protected override void OnPaint(PaintEventArgs e)
        {
            Graphics g = e.Graphics;
            Color under = Parent != null ? Parent.BackColor : Look.Paper;
            g.Clear(under);
            Color line = over || (Focused && ShowFocusCues) ? Look.Accent : hover ? Draw.Mix(Look.Line, Look.Ink, 0.3f) : Look.Line;
            Draw.Box(g, ClientRectangle, 6, Look.Paper, line);
            if (Shown != null)
            {
                g.InterpolationMode = InterpolationMode.HighQualityBicubic;
                using (GraphicsPath p = Draw.Round(new RectangleF(0.5f, 0.5f, Width - 1, Height - 1), Look.S(6)))
                using (TextureBrush b = new TextureBrush(Shown))
                {
                    b.ScaleTransform((float)Width / Shown.Width, (float)Height / Shown.Height);
                    g.FillPath(b, p);
                    using (Pen pen = new Pen(line)) g.DrawPath(pen, p);
                }
            }
            else
            {
                string glyph = File == "" ? Glyph.Add : Video ? Glyph.Video : Glyph.Picture;
                Draw.Label(g, glyph, Look.IconMark, new Rectangle(0, 0, Width, Height - Look.S(22)), Look.Muted, TextFormatFlags.HorizontalCenter);
                Draw.Label(g, File == "" ? Empty : Path.GetFileName(File), Look.Small, new Rectangle(Look.S(8), Height / 2 + Look.S(4), Width - Look.S(16), Look.S(22)), Look.Muted, TextFormatFlags.HorizontalCenter | TextFormatFlags.EndEllipsis);
            }
            if (Badge != null && File != "")
            {
                Rectangle r = new Rectangle(Look.S(5), Look.S(5), TextRenderer.MeasureText(Badge, Look.Small).Width + Look.S(6), Look.S(20));
                Draw.Box(g, r, 4, Look.Paper, Look.Paper);
                Draw.Label(g, Badge, Look.Small, r, Look.Ink, TextFormatFlags.HorizontalCenter);
            }
            if (CanRemove && (hover || Focused))
            {
                Draw.Box(g, Cross, 4, Look.Paper, Look.Line);
                Draw.Label(g, Glyph.Remove, Look.IconSmall, Cross, Look.Ink, TextFormatFlags.HorizontalCenter);
            }
        }
    }

    // The row above the projects that opens the texts of the home page and the footer
    class HomeRow : Control
    {
        public Home Home = new Home();
        public bool On;
        bool hover;

        public HomeRow()
        {
            SetStyle(ControlStyles.UserPaint | ControlStyles.AllPaintingInWmPaint | ControlStyles.OptimizedDoubleBuffer | ControlStyles.Selectable, true);
            Cursor = Cursors.Hand;
            AccessibleRole = AccessibleRole.PushButton;
            AccessibleName = "Home page and footer";
        }

        protected override void OnMouseEnter(EventArgs e) { hover = true; Invalidate(); base.OnMouseEnter(e); }
        protected override void OnMouseLeave(EventArgs e) { hover = false; Invalidate(); base.OnMouseLeave(e); }
        protected override void OnMouseDown(MouseEventArgs e) { Focus(); base.OnMouseDown(e); }
        protected override void OnGotFocus(EventArgs e) { Invalidate(); base.OnGotFocus(e); }
        protected override void OnLostFocus(EventArgs e) { Invalidate(); base.OnLostFocus(e); }
        protected override void OnKeyDown(KeyEventArgs e) { base.OnKeyDown(e); if (e.KeyCode == Keys.Enter || e.KeyCode == Keys.Space) { e.Handled = true; OnClick(EventArgs.Empty); } }

        protected override void OnPaint(PaintEventArgs e)
        {
            Graphics g = e.Graphics;
            g.Clear(Look.Paper);
            Rectangle lit = Rectangle.Inflate(ClientRectangle, -Look.S(2), -Look.S(2));
            Color fill = Draw.Mix(Look.Paper, Look.Ink, On ? 0.10f : 0.05f);
            if (On || hover || Focused) Draw.Box(g, lit, 5, fill, Focused && ShowFocusCues ? Look.Accent : fill);
            if (On) Draw.Box(g, new Rectangle(lit.X, Height / 2 - Look.S(10), Look.S(3), Look.S(20)), 2, Look.Accent, Look.Accent);
            Rectangle pic = new Rectangle(Look.S(46), (Height - Look.S(36)) / 2, Look.S(64), Look.S(36));
            Draw.Box(g, pic, 4, Look.Paper2, Look.Line);
            Image image = Previews.Of(Home.poster);
            if (image != null)
                using (GraphicsPath path = Draw.Round(pic, Look.S(4)))
                {
                    g.InterpolationMode = InterpolationMode.HighQualityBicubic;
                    g.SetClip(path);
                    g.DrawImage(image, pic);
                    g.ResetClip();
                }
            int x = pic.Right + Look.S(10), w = Width - x - Look.S(Home.Dirty ? 24 : 8);
            Draw.Label(g, "Home page and footer", Look.Bold, new Rectangle(x, Height / 2 - Look.S(20), w, Look.S(20)), Look.Ink, TextFormatFlags.EndEllipsis | TextFormatFlags.NoPadding);
            Draw.Label(g, "Name, showreel, numbers, links", Look.Small, new Rectangle(x, Height / 2 + Look.S(1), w, Look.S(18)), Look.Muted, TextFormatFlags.EndEllipsis | TextFormatFlags.NoPadding);
            g.SmoothingMode = SmoothingMode.AntiAlias;
            if (Home.Dirty) using (SolidBrush b = new SolidBrush(Look.Amber)) g.FillEllipse(b, Width - Look.S(18), Height / 2 - Look.S(4), Look.S(8), Look.S(8));
        }
    }

    // The projects in the order the site shows them: a check box to show one, drag to move it
    class ProjectList : ListBox
    {
        public Action<Project> Toggled;
        public Action<int, int> Moved;
        int from = -1, to = -1, hover = -1;
        bool dragging;
        Point pressed;

        public ProjectList()
        {
            DrawMode = DrawMode.OwnerDrawFixed;
            BorderStyle = BorderStyle.None;
            IntegralHeight = false;
            Font = Look.Body;
            BackColor = Look.Paper;
            ForeColor = Look.Ink;
            ItemHeight = Look.S(60);
            AccessibleName = "Projects";
            Draw.Scrollbars(this);
        }

        Rectangle Box(Rectangle row) { return new Rectangle(row.X + Look.S(14), row.Y + (row.Height - Look.S(18)) / 2, Look.S(18), Look.S(18)); }
        bool OnBox(int i, Point p) { Rectangle r = Box(GetItemRectangle(i)); r.Inflate(Look.S(8), Look.S(12)); return r.Contains(p); }
        int At(Point p) { int i = IndexFromPoint(p); return i >= 0 && i < Items.Count && GetItemRectangle(i).Contains(p) ? i : -1; }

        protected override void OnDrawItem(DrawItemEventArgs e)
        {
            if (e.Index < 0 || e.Index >= Items.Count) return;
            Project p = (Project)Items[e.Index];
            // Drawn aside first, so nothing flickers
            using (Bitmap b = new Bitmap(e.Bounds.Width, e.Bounds.Height))
            {
                using (Graphics g = Graphics.FromImage(b)) Row(g, new Rectangle(Point.Empty, e.Bounds.Size), p, e.Index);
                e.Graphics.DrawImageUnscaled(b, e.Bounds.Location);
            }
        }

        void Row(Graphics g, Rectangle r, Project p, int index)
        {
            g.Clear(Look.Paper);
            g.TextRenderingHint = System.Drawing.Text.TextRenderingHint.ClearTypeGridFit;
            bool on = index == SelectedIndex;
            Rectangle lit = Rectangle.Inflate(r, -Look.S(2), -Look.S(2));
            Color fill = Draw.Mix(Look.Paper, Look.Ink, on ? 0.10f : 0.05f);
            if (on || index == hover) Draw.Box(g, lit, 5, fill, Focused && on && ShowFocusCues ? Look.Accent : fill);
            if (on) Draw.Box(g, new Rectangle(lit.X, r.Height / 2 - Look.S(10), Look.S(3), Look.S(20)), 2, Look.Accent, Look.Accent);
            Tick.Mark(g, Box(r), !p.draft, false, false, Look.Paper);

            Rectangle pic = new Rectangle(Look.S(46), (r.Height - Look.S(36)) / 2, Look.S(64), Look.S(36));
            Image image = Previews.Of(p.Picture);
            Draw.Box(g, pic, 4, Look.Paper2, Look.Line);
            if (image != null)
                using (GraphicsPath path = Draw.Round(pic, Look.S(4)))
                using (ImageAttributes a = new ImageAttributes())
                {
                    if (p.draft) a.SetColorMatrix(new ColorMatrix { Matrix33 = 0.35f });
                    g.InterpolationMode = InterpolationMode.HighQualityBicubic;
                    g.SetClip(path);
                    g.DrawImage(image, pic, 0, 0, image.Width, image.Height, GraphicsUnit.Pixel, a);
                    g.ResetClip();
                }

            int x = pic.Right + Look.S(10), w = r.Width - x - Look.S(p.Dirty ? 24 : 8);
            Color ink = p.draft ? Look.Muted : Look.Ink;
            Draw.Label(g, p.title == "" ? "New project" : p.title, Look.Bold, new Rectangle(x, r.Height / 2 - Look.S(20), w, Look.S(20)), ink, TextFormatFlags.EndEllipsis | TextFormatFlags.NoPadding);
            Draw.Label(g, p.draft ? "Hidden" : p.suite != "" ? p.suite : p.company, Look.Small, new Rectangle(x, r.Height / 2 + Look.S(1), w, Look.S(18)), Look.Muted, TextFormatFlags.EndEllipsis | TextFormatFlags.NoPadding);
            if (p.Dirty) using (SolidBrush b = new SolidBrush(Look.Amber)) g.FillEllipse(b, r.Right - Look.S(18), r.Height / 2 - Look.S(4), Look.S(8), Look.S(8));
            if (dragging && to != from && index == to)
                using (SolidBrush b = new SolidBrush(Look.Accent)) g.FillRectangle(b, Look.S(4), to < from ? 0 : r.Height - Look.S(2), r.Width - Look.S(8), Look.S(2));
        }

        protected override void WndProc(ref Message m)
        {
            // A click on a check box leaves the open project open
            if (m.Msg == 0x201 || m.Msg == 0x203)
            {
                Point p = new Point((short)(long)m.LParam, (short)((long)m.LParam >> 16));
                int i = At(p);
                if (i >= 0 && OnBox(i, p)) { Toggled((Project)Items[i]); return; }
            }
            // While the button is down Windows would select each row the pointer passes
            if (m.Msg == 0x200 && ((long)m.WParam & 1) != 0)
            {
                OnMouseMove(new MouseEventArgs(MouseButtons.Left, 0, (short)(long)m.LParam, (short)((long)m.LParam >> 16), 0));
                return;
            }
            base.WndProc(ref m);
        }

        protected override void OnMouseDown(MouseEventArgs e)
        {
            base.OnMouseDown(e);
            from = e.Button == MouseButtons.Left ? At(e.Location) : -1;
            to = from;
            pressed = e.Location;
        }

        protected override void OnMouseMove(MouseEventArgs e)
        {
            if (e.Button != MouseButtons.Left) base.OnMouseMove(e);
            int i = At(e.Location);
            if (i != hover) { hover = i; Invalidate(); }
            Cursor = i >= 0 ? Cursors.Hand : Cursors.Default;
            if (e.Button != MouseButtons.Left || from < 0) return;
            if (!dragging && Math.Abs(e.Y - pressed.Y) > Look.S(6)) dragging = true;
            if (!dragging) return;
            Cursor = Cursors.SizeNS;
            if (e.Y < 0 && TopIndex > 0) TopIndex--;
            else if (e.Y > Height) TopIndex++;
            int t = e.Y < 0 ? TopIndex : i >= 0 ? i : Items.Count - 1;
            if (t != to) { to = t; Invalidate(); }
        }

        protected override void OnMouseUp(MouseEventArgs e)
        {
            base.OnMouseUp(e);
            int a = from, b = to;
            bool drop = dragging && a >= 0 && b >= 0 && a != b;
            dragging = false;
            from = to = -1;
            Invalidate();
            if (drop) Moved(a, b);
        }

        protected override void OnMouseLeave(EventArgs e) { base.OnMouseLeave(e); hover = -1; Invalidate(); }

        protected override void OnKeyDown(KeyEventArgs e)
        {
            if (SelectedIndex >= 0 && e.KeyCode == Keys.Space) { e.Handled = e.SuppressKeyPress = true; Toggled((Project)SelectedItem); }
            else if (SelectedIndex >= 0 && e.Alt && (e.KeyCode == Keys.Up || e.KeyCode == Keys.Down))
            {
                e.Handled = true;
                int t = SelectedIndex + (e.KeyCode == Keys.Up ? -1 : 1);
                if (t >= 0 && t < Items.Count) Moved(SelectedIndex, t);
            }
            else base.OnKeyDown(e);
        }
    }

    // ---------- window ----------

    class MainWindow : Form
    {
        internal Contents contents = new Contents();
        internal List<Project> projects { get { return contents.projects; } }
        internal Home home { get { return contents.home; } }
        internal Project open;
        internal bool onHome; // the home page and footer are open in place of a project
        internal readonly HomeRow homeRow = new HomeRow();
        internal readonly ProjectList list = new ProjectList();
        internal readonly ScrollHost page = new ScrollHost();
        readonly Button up, down, add, save, discard, view, reload, minimize, close;
        readonly Label title, status, count;
        readonly Emblem mark;
        List<string> savedOrder = new List<string>();
        List<Section> sections = new List<Section>();
        List<Tile> tiles = new List<Tile>();
        bool filling, busy;
        int nextKey;

        const int ListWidth = 300, PageWidth = 680, Pad = 16, Top0 = 48, Foot = 60;

        public MainWindow()
        {
            Text = Program.Name;
            FormBorderStyle = FormBorderStyle.None;
            StartPosition = FormStartPosition.CenterScreen;
            BackColor = Look.Paper;
            ForeColor = Look.Ink;
            Font = Look.Body;
            AutoScaleMode = AutoScaleMode.None;
            KeyPreview = true;
            try { Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath); } catch { }
            Rectangle area = Screen.PrimaryScreen.WorkingArea;
            ClientSize = new Size(Look.S(Pad + ListWidth + 20 + PageWidth + 24 + Pad), Math.Min(Look.S(860), area.Height - Look.S(40)));
            MinimumSize = new Size(Width, Look.S(420));
            MaximumSize = new Size(Width, 10000);
            Previews.Window = this;
            Previews.Changed += delegate { ShowPreviews(); };

            mark = new Emblem(true, 22);
            title = UI.Text(Program.Name, Look.Bold, Look.Ink);
            reload = UI.IconButton(Glyph.Reload, "Reload from the project files");
            minimize = UI.IconButton(Glyph.Minimize, "Minimize");
            close = UI.IconButton(Glyph.Close, "Close");
            close.FlatAppearance.MouseOverBackColor = Look.CloseHover;
            count = UI.Text("", Look.Small, Look.Muted);
            up = UI.IconButton(Glyph.Up, "Move up (Alt+Up)");
            down = UI.IconButton(Glyph.Down, "Move down (Alt+Down)");
            add = UI.TextButton("New project", false);
            add.Margin = Padding.Empty;
            status = UI.Text("", Look.Body, Look.Muted);
            status.AutoSize = false;
            status.TextAlign = ContentAlignment.MiddleLeft;
            status.AutoEllipsis = true;
            view = UI.TextButton("View page", false);
            discard = UI.TextButton("Discard changes", false);
            save = UI.TextButton("Save", true);
            UI.Tips.SetToolTip(save, "Ctrl+S");
            Controls.AddRange(new Control[] { mark, title, reload, minimize, close, homeRow, count, up, down, list, add, page, status, view, discard, save });

            MouseEventHandler drag = (s, e) => { if (e.Button == MouseButtons.Left) Native.Drag(this); };
            foreach (Control c in new Control[] { this, mark, title }) c.MouseDown += drag;
            close.Click += delegate { Close(); };
            minimize.Click += delegate { WindowState = FormWindowState.Minimized; };
            reload.Click += delegate { if (Sure("Reload")) Reload(open == null ? null : open.id); };
            homeRow.Click += delegate { OpenHome(); };
            up.Click += delegate { Shift(-1); };
            down.Click += delegate { Shift(1); };
            add.Click += delegate { New(); };
            save.Click += delegate { Save(); };
            discard.Click += delegate { if (UI.Ask(this, "Discard every change you have not saved?", "Discard", true)) Reload(open == null ? null : open.id); };
            view.Click += delegate { View(); };
            list.SelectedIndexChanged += delegate { if (!filling && list.SelectedItem != null) Open((Project)list.SelectedItem); };
            list.Toggled = Toggle;
            list.Moved = Move;
        }

        protected override CreateParams CreateParams
        {
            get { CreateParams p = base.CreateParams; p.Style |= 0x20000; return p; } // minimizes from the taskbar too
        }

        protected override void OnHandleCreated(EventArgs e) { base.OnHandleCreated(e); Draw.Frame(Handle, true); }
        protected override void OnLoad(EventArgs e) { base.OnLoad(e); Reload(null); }

        protected override void OnFormClosing(FormClosingEventArgs e)
        {
            if (busy) e.Cancel = true;
            else if (e.CloseReason == CloseReason.UserClosing && !Sure("Close")) e.Cancel = true;
            base.OnFormClosing(e);
        }

        protected override bool ProcessCmdKey(ref Message m, Keys k)
        {
            if (k == (Keys.Control | Keys.S)) { Save(); return true; }
            if (k == (Keys.Control | Keys.N)) { New(); return true; }
            return base.ProcessCmdKey(ref m, k);
        }

        // The bottom edge makes the window taller or shorter
        protected override void WndProc(ref Message m)
        {
            base.WndProc(ref m);
            if (m.Msg != 0x84 || (int)m.Result != 1) return;
            Point p = PointToClient(new Point((short)(long)m.LParam, (short)((long)m.LParam >> 16)));
            if (p.Y > ClientSize.Height - Look.S(8)) m.Result = (IntPtr)15;
        }

        protected override void OnLayout(LayoutEventArgs e)
        {
            base.OnLayout(e);
            if (save == null) return;
            int pad = Look.S(Pad), w = ClientSize.Width, h = ClientSize.Height, top = Look.S(Top0), foot = Look.S(Foot), left = Look.S(ListWidth);
            mark.Location = new Point(pad, Look.S(13));
            title.Location = new Point(mark.Right + Look.S(4), mark.Top + (mark.Height - title.PreferredHeight) / 2);
            reload.Location = new Point(title.Left + title.PreferredWidth + Look.S(6), Look.S(11));
            close.Location = new Point(w - pad - close.Width + Look.S(4), Look.S(11));
            minimize.Location = new Point(close.Left - minimize.Width - Look.S(2), Look.S(11));
            homeRow.SetBounds(pad, top, left, Look.S(60));
            int side = homeRow.Bottom + Look.S(8);
            count.Location = new Point(pad - Look.S(2), side + Look.S(8));
            down.Location = new Point(pad + left - down.Width, side + Look.S(2));
            up.Location = new Point(down.Left - up.Width - Look.S(2), side + Look.S(2));
            list.SetBounds(pad, side + Look.S(34), left, h - side - Look.S(34) - foot);
            page.SetBounds(pad + left + Look.S(20), top, w - pad - left - Look.S(20) - Look.S(6), h - top - foot);
            int y = h - foot + (foot - Look.InputHeight) / 2;
            add.Location = new Point(pad, y);
            save.Location = new Point(w - pad - save.Width, y);
            discard.Location = new Point(save.Left - discard.Width - Look.S(8), y);
            view.Location = new Point(discard.Left - view.Width - Look.S(8), y);
            status.SetBounds(page.Left, y, Math.Max(0, view.Left - page.Left - Look.S(12)), Look.InputHeight);
        }

        protected override void OnPaint(PaintEventArgs e)
        {
            base.OnPaint(e);
            int y = ClientSize.Height - Look.S(Foot);
            using (Pen p = new Pen(Look.Line)) e.Graphics.DrawLine(p, Look.S(Pad), y, ClientSize.Width - Look.S(Pad), y);
        }

        // ---------- state ----------

        internal bool OrderChanged { get { return !projects.Select(p => p.key).SequenceEqual(savedOrder); } }
        internal bool Unsaved { get { return OrderChanged || home.Dirty || projects.Any(p => p.Dirty); } }
        bool Sure(string verb) { return !Unsaved || UI.Ask(this, verb + " without saving your changes?", verb, true); }

        internal void Reload(string select)
        {
            try { contents = Files.Load(); }
            catch (Exception e) { UI.Say(this, e.Message); return; }
            savedOrder = projects.Select(p => p.key).ToList();
            Previews.Forget();
            bool stay = onHome && select == null;
            open = null;
            homeRow.Home = home;
            Fill(stay ? null : projects.FirstOrDefault(p => p.id == select) ?? projects.FirstOrDefault());
            if (stay) OpenHome();
            Previews.Want(projects.Select(p => p.Picture).Concat(new[] { home.poster }));
            Refresh("");
            if (contents.problems.Count > 0) UI.Say(this, "These projects could not be read and are left alone:\n\n" + string.Join("\n", contents.problems));
        }

        void Fill(Project select)
        {
            filling = true;
            int first = list.TopIndex;
            list.BeginUpdate();
            list.Items.Clear();
            list.Items.AddRange(projects.ToArray());
            list.SelectedItem = select;
            if (first >= 0 && first < list.Items.Count) list.TopIndex = first;
            list.EndUpdate();
            filling = false;
            if (select != open) Open(select);
        }

        void Refresh(string said)
        {
            int shown = projects.Count(p => !p.draft), changed = projects.Count(p => p.Dirty);
            count.Text = shown + " of " + projects.Count + " projects shown";
            int i = projects.IndexOf(open);
            up.Enabled = i > 0;
            down.Enabled = i >= 0 && i < projects.Count - 1;
            view.Enabled = onHome || open != null && open.id != "" && !open.draft;
            save.Enabled = discard.Enabled = Unsaved && !busy;
            List<string> parts = new List<string>();
            if (home.Dirty) parts.Add("home page");
            if (changed > 0) parts.Add(changed == 1 ? "1 project" : changed + " projects");
            if (parts.Count == 0) parts.Add("new order");
            string all = string.Join(" and ", parts);
            status.Text = !Unsaved ? said : char.ToUpper(all[0]) + all.Substring(1) + " not saved yet";
            homeRow.On = onHome;
            homeRow.Invalidate();
            list.Invalidate();
        }

        void Changed(Project p) { p.Touch(); Refresh(""); }
        void HomeChanged() { home.Touch(); Refresh(""); }

        internal void Toggle(Project p)
        {
            if (p.FromFolder) { UI.Say(this, "This page is made from a folder in Pages. Change its Draft line in page.txt instead."); return; }
            p.draft = !p.draft;
            Changed(p);
            if (!p.draft || p.id == "") return;
            string[] links = projects.Where(o => o != p && !o.draft && Regex.IsMatch(o.body, "/projects/" + Regex.Escape(p.id) + "(?![\\w-])")).Select(o => o.title).ToArray();
            if (links.Length > 0) UI.Say(this, "The text of " + string.Join(" and ", links) + " links to " + p.title + ". That link stops working while it is hidden.");
        }

        internal new void Move(int from, int to)
        {
            Project p = projects[from];
            projects.RemoveAt(from);
            projects.Insert(to, p);
            Fill(open);
            Refresh("");
        }

        void Shift(int by) { int i = projects.IndexOf(open); if (i >= 0 && i + by >= 0 && i + by < projects.Count) Move(i, i + by); }

        internal void New()
        {
            Project p = new Project { key = "new-" + nextKey++, company = "Personal project", role = "Author", start = DateTime.Now.ToString("yyyy-MM"), Dirty = true };
            projects.Insert(0, p);
            Fill(p);
            Refresh("");
            TextBox first = page.Controls.Count > 0 ? Boxes(page).FirstOrDefault() : null;
            if (first != null) first.Focus();
        }

        static IEnumerable<TextBox> Boxes(Control c) { return c.Controls.Cast<Control>().SelectMany(x => x is TextBox ? new[] { (TextBox)x } : Boxes(x)); }

        internal void Save()
        {
            if (busy || !Unsaved) return;
            List<Project> changed = projects.Where(p => p.Dirty).ToList();
            List<string> order = OrderChanged ? projects.Select(p => p.key).ToList() : null;
            Home site = home.Dirty ? home : null;
            string at = open == null ? null : open.key;
            Busy(true, "Saving");
            Dictionary<string, string> ids = null;
            string error = null;
            // Pictures take a few seconds, so the window keeps painting meanwhile
            Thread t = new Thread(delegate() { try { ids = Files.Save(changed, order, site); } catch (Exception e) { error = e.Message; } });
            t.Start();
            while (!t.Join(15)) Application.DoEvents();
            Busy(false, "");
            if (error != null) { Refresh(""); UI.Say(this, error); return; }
            int scroll = -page.AutoScrollPosition.Y;
            string id;
            Reload(at != null && ids.TryGetValue(at, out id) ? id : at);
            page.AutoScrollPosition = new Point(0, scroll);
            Refresh("Saved. Commit and publish in LaunchWick.");
        }

        void Busy(bool on, string text)
        {
            busy = on;
            foreach (Control c in new Control[] { homeRow, list, page, add, up, down, reload, view, discard, save, close }) c.Enabled = !on;
            status.Text = text;
            UseWaitCursor = on;
        }

        void View()
        {
            const int port = 4321;
            bool runs = false;
            foreach (string host in new[] { "127.0.0.1", "::1" })
                try { using (TcpClient c = new TcpClient(host.Contains(":") ? AddressFamily.InterNetworkV6 : AddressFamily.InterNetwork)) runs |= c.ConnectAsync(host, port).Wait(400) && c.Connected; } catch { }
            if (!runs) { UI.Say(this, "The site is not running on this PC. Press Run for Portfolio in LaunchWick, then try again."); return; }
            Process.Start("http://localhost:" + port + (onHome ? "/" : "/projects/" + open.id));
        }

        // ---------- the page of one project ----------

        internal void OpenHome()
        {
            open = null;
            onHome = true;
            filling = true;
            list.SelectedIndex = -1;
            filling = false;
            Build(0);
            Refresh(status.Text);
        }

        internal void Open(Project p) { open = p; onHome = false; Build(0); Refresh(status.Text); }

        Section Add(string title)
        {
            Section s = new Section(title, Look.S(PageWidth));
            sections.Add(s);
            return s;
        }

        // Builds the fields again after a part was added, moved or removed, at the same scroll position
        void Again() { if (onHome) HomeChanged(); else Changed(open); Build(-page.AutoScrollPosition.Y); }

        void Build(int scroll)
        {
            page.SuspendLayout();
            Control[] old = page.Controls.Cast<Control>().ToArray();
            page.AutoScrollPosition = Point.Empty;
            page.Controls.Clear();
            sections = new List<Section>();
            tiles = new List<Tile>();
            if (onHome) { NameAndText(home); Showreel(home); Numbers(home); Headings(home); Footer(home); }
            else if (open != null)
            {
                if (open.FromFolder) FolderPage(open);
                else { Basics(open); Media(open); Gallery(open); About(open); CaseStudies(open); Extras(open); }
            }
            foreach (Section s in sections) { s.Flow(); page.Controls.Add(s); }
            Stack();
            foreach (Section s in sections) s.Resized += Stack;
            page.ResumeLayout();
            page.AutoScrollPosition = new Point(0, scroll);
            ShowPreviews();
            Previews.Want(tiles.Select(t => t.Source));
            // After the click that asked for this has ended, because its button is among them
            if (old.Length > 0 && IsHandleCreated) BeginInvoke(new Action(() => { foreach (Control c in old) c.Dispose(); }));
        }

        void Stack()
        {
            int y = page.AutoScrollPosition.Y;
            foreach (Section s in sections) { s.Location = new Point(0, y); y += s.Height + Look.S(14); }
        }

        void ShowPreviews()
        {
            foreach (Tile t in tiles) { t.Shown = Previews.Of(t.Source); t.Invalidate(); }
            homeRow.Invalidate();
            list.Invalidate();
        }

        void NameAndText(Home h)
        {
            Section s = Add("Name and description");
            s.Text1("Name", h.name, v => { h.name = v; HomeChanged(); }, 0, 2);
            s.Text1("Job title, in the browser tab and for Google", h.title, v => { h.title = v; HomeChanged(); }, 1, 2);
            s.Text2("Description under your name", h.sentence, 2, v => { h.sentence = v; HomeChanged(); });
            s.Text2("Description for Google and shared links", h.intro, 2, v => { h.intro = v; HomeChanged(); });
        }

        void Showreel(Home h)
        {
            Section s = Add("Showreel");
            Tile video = NewTile(h.video, (s.Inside - Look.S(16)) / 2);
            video.Video = true;
            video.Poster = h.poster;
            video.Empty = "Add mp4";
            video.Picked = f =>
            {
                if (!Fits(f[0])) return;
                string poster = VideoFrame.Of(f[0]);
                if (poster == "") { UI.Say(this, "Windows could not take a still from this video, and the banner needs one. Export it as an H.264 mp4."); return; }
                h.video = f[0];
                h.poster = poster;
                Again();
            };
            s.Field("Banner video, plays silently behind your name", video, 0, 2).AccessibleName = "Banner video";
            s.Text1("Full showreel on YouTube, link or video ID", h.showreel, v => { h.showreel = v.Trim(); HomeChanged(); }, hint: "https://youtu.be/...");
        }

        void Numbers(Home h)
        {
            Section s = Add("Numbers");
            for (int n = 0; n < h.stats.Count; n++)
            {
                Stat x = h.stats[n];
                s.Text1("Number " + (n + 1), x.number, v => { x.number = v; HomeChanged(); }, 0, 5, "145+");
                s.Text1("Description", x.label, v => { x.label = v; HomeChanged(); }, 1, 5, null, null, 4);
            }
        }

        void Headings(Home h)
        {
            Section s = Add("Work list");
            s.Text1("Heading above the projects", h.workHeading, v => { h.workHeading = v; HomeChanged(); });
        }

        void Footer(Home h)
        {
            Section s = Add("Footer");
            s.Text1("Heading", h.footerHeading, v => { h.footerHeading = v; HomeChanged(); });
            s.Text1("Location, after your name", h.location, v => { h.location = v; HomeChanged(); }, 0, 2);
            s.Text1("Citizenship and visa", h.workAuth, v => { h.workAuth = v; HomeChanged(); }, 1, 2);
            s.Text1("Email", h.email, v => { h.email = v.Trim(); HomeChanged(); });
            s.Text1("Phone, empty to hide", h.phone, v => { h.phone = v; HomeChanged(); }, 0, 2);
            s.Text1("WhatsApp number or link, empty to hide", h.whatsapp, v => { h.whatsapp = v.Trim(); HomeChanged(); }, 1, 2);

            Section l = Add("Footer links");
            for (int n = 0; n < h.links.Count; n++)
            {
                SiteLink x = h.links[n];
                l.Text1("Link " + (n + 1) + " text", x.label, v => { x.label = v; HomeChanged(); }, 0, 3, "LinkedIn");
                l.Text1("Address, clear both to remove", x.url, v => { x.url = v.Trim(); HomeChanged(); }, 1, 3, "https://", null, 2);
            }
            Button add = UI.TextButton("Add link", false);
            add.Click += delegate { h.links.Add(new SiteLink()); Again(); };
            l.Field(null, add);
            l.Note("The References link after these opens an email to your address.");
        }

        bool Fits(string video)
        {
            if (new FileInfo(video).Length <= 25L * 1024 * 1024) return true;
            UI.Say(this, Path.GetFileName(video) + " is over 25 MB, which Cloudflare refuses. Export a smaller one.");
            return false;
        }

        void FolderPage(Project p)
        {
            Section s = Add(p.title);
            s.Note("This page is made from a folder in Pages. Edit page.txt and the pictures there. Its place in the list can change here.");
            Button b = UI.TextButton("Open folder", false);
            b.Click += delegate { Process.Start("explorer.exe", "\"" + p.folder.Replace('/', '\\') + "\""); };
            s.Field(null, b);
        }

        void Basics(Project p)
        {
            Section s = Add("Project");
            Action touch = () => Changed(p);
            s.Text1("Title", p.title, v => { p.title = v; touch(); }, hint: p.id == "" ? "Also becomes the address of the page" : null);
            s.Text1("Tagline, one line under the title and in the list", p.tagline, v => { p.tagline = v; touch(); });
            s.Text1("Company", p.company, v => { p.company = v; touch(); }, 0, 2, null, contents.companies);
            s.Text1("Your role", p.role, v => { p.role = v; touch(); }, 1, 2);
            s.Text1("Start, year and month", p.start, v => { p.start = v.Trim(); touch(); }, 0, 3, "2026-12");
            s.Text1("End, empty for current work", p.end, v => { p.end = v.Trim(); touch(); }, 1, 3, "Now");
            Picker suite = UI.Pick(100);
            suite.AccessibleName = "Suite";
            suite.Items.Add("None");
            suite.Items.AddRange(contents.suites.ToArray());
            suite.SelectedItem = p.suite == "" ? "None" : p.suite;
            suite.SelectedIndexChanged += delegate { p.suite = suite.SelectedIndex == 0 ? "" : (string)suite.SelectedItem; touch(); };
            s.Field("Suite", suite, 2, 3);

            FlowLayoutPanel clients = new FlowLayoutPanel { AutoSize = false, WrapContents = true, BackColor = Look.Paper2, Margin = Padding.Empty };
            foreach (string name in contents.clients.Union(p.clients))
            {
                string client = name;
                Tick t = new Tick { Text = client, Checked = p.clients.Contains(client), Margin = Look.P(0, 0, 18, 6) };
                t.CheckedChanged += delegate { if (t.Checked) p.clients.Add(client); else p.clients.Remove(client); touch(); };
                clients.Controls.Add(t);
            }
            s.Field("Shipped for, shown as logos", clients);
            clients.Height = clients.GetPreferredSize(new Size(clients.Width, 0)).Height;
            s.Text2("Stack, one per line", string.Join("\n", p.stack), 3, v => { p.stack = Split(v); touch(); });
        }

        static List<string> Split(string v) { return v.Split('\n').Select(x => x.Trim()).Where(x => x != "").ToList(); }

        Tile NewTile(string file, int width)
        {
            Tile t = new Tile(width) { File = file };
            tiles.Add(t);
            return t;
        }

        void Media(Project p)
        {
            Section s = Add("Video and thumbnail");
            int w = (s.Inside - Look.S(32)) / 3;

            Tile video = NewTile(p.video, w);
            video.Video = true;
            video.Poster = p.poster;
            video.Empty = "Add mp4";
            video.Picked = f =>
            {
                if (!Fits(f[0])) return;
                p.video = f[0];
                p.poster = VideoFrame.Of(f[0]);
                if (p.poster == "") UI.Say(this, "Windows could not take a still from this video. The page works, but shows no picture while the video loads.");
                Again();
            };
            video.Removed = () => { p.video = p.poster = ""; Again(); };
            s.Field("Banner video, plays silently", video, 0, 3).AccessibleName = "Banner video";

            Tile still = NewTile(p.still, w);
            still.Empty = "Add picture";
            still.Picked = f => { p.still = f[0]; Again(); };
            still.Removed = () => { p.still = ""; Again(); };
            s.Field("Banner picture, without a video", still, 1, 3).AccessibleName = "Banner picture";

            Tile thumb = NewTile(p.thumb, w);
            thumb.Empty = "Add picture";
            thumb.Picked = f => { p.thumb = f[0]; Again(); };
            thumb.Removed = () => { p.thumb = ""; Again(); };
            s.Field("Thumbnail in the project list", thumb, 2, 3).AccessibleName = "Thumbnail";
            s.Note("Without a thumbnail the list shows a still from the video, then the banner picture, then the first gallery picture.");
            s.Text1("Trailer on YouTube, link or video ID", p.youtube, v => { p.youtube = v.Trim(); Changed(p); }, hint: "https://youtu.be/...");
        }

        void Gallery(Project p)
        {
            Section s = Add(p.gallery.Count == 0 ? "Gallery" : "Gallery, " + p.gallery.Count + (p.gallery.Count == 1 ? " picture" : " pictures"));
            const int columns = 4;
            int w = (s.Inside - Look.S(16) * (columns - 1)) / columns;
            for (int n = 0; n <= p.gallery.Count; n++)
            {
                int i = n;
                bool last = i == p.gallery.Count;
                Tile t = NewTile(last ? "" : p.gallery[i], w);
                t.AccessibleName = last ? "Add pictures" : "Picture " + (i + 1);
                t.Badge = (i + 1).ToString();
                t.Many = true;
                t.Empty = "Add pictures";
                t.Picked = f => { p.gallery.InsertRange(i, f); Again(); };
                t.Dropped = o =>
                {
                    int a = p.gallery.IndexOf(o.File);
                    if (a < 0) return;
                    string moved = p.gallery[a];
                    p.gallery.RemoveAt(a);
                    p.gallery.Insert(Math.Min(i, p.gallery.Count), moved);
                    Again();
                };
                if (!last)
                {
                    t.Removed = () => { p.gallery.RemoveAt(i); Again(); };
                    t.Moved = by =>
                    {
                        if (i + by < 0 || i + by >= p.gallery.Count) return;
                        string moved = p.gallery[i];
                        p.gallery.RemoveAt(i);
                        p.gallery.Insert(i + by, moved);
                        Again();
                        Tile now = tiles.FirstOrDefault(x => x.Dropped != null && x.File == moved);
                        if (now != null) now.Focus();
                    };
                }
                s.Field(null, t, i % columns, columns);
            }
            s.Note("Drag pictures to change their order. The page shows the first 5, the viewer shows all. Pictures you take out move to the _spare folder.");
        }

        void About(Project p)
        {
            Section s = Add("Overview");
            s.Text2("Paragraphs with an empty line between them. **Bold** and [links](https://example.com) work.", p.body, 6, v => { p.body = v.Trim(); Changed(p); });
        }

        void CaseStudies(Project p)
        {
            for (int n = 0; n < p.highlights.Count; n++)
            {
                int i = n;
                Highlight h = p.highlights[i];
                Action touch = () => Changed(p);
                Section s = Add("Case study " + (i + 1));
                s.Tool(Glyph.Up, "Move up", i > 0, () => { p.highlights.RemoveAt(i); p.highlights.Insert(i - 1, h); Again(); });
                s.Tool(Glyph.Down, "Move down", i < p.highlights.Count - 1, () => { p.highlights.RemoveAt(i); p.highlights.Insert(i + 1, h); Again(); });
                s.Tool(Glyph.Remove, "Remove case study", true, () =>
                {
                    bool empty = (h.name + h.role + h.challenge + h.solution + h.impact).Trim() == "";
                    if (empty || UI.Ask(this, "Remove the case study " + h.name + "?", "Remove", true)) { p.highlights.Remove(h); Again(); }
                });
                s.Text1("Name", h.name, v => { h.name = v; touch(); }, 0, 2);
                s.Text1("Your role", h.role, v => { h.role = v; touch(); }, 1, 2);
                s.Text2("Challenge", h.challenge, 2, v => { h.challenge = v; touch(); });
                s.Text2("Solution", h.solution, 2, v => { h.solution = v; touch(); });
                s.Text2("Impact", h.impact, 2, v => { h.impact = v; touch(); });
            }
            Section more = Add(p.highlights.Count == 0 ? "Case studies" : "More case studies");
            Button add = UI.TextButton("Add case study", false);
            add.Click += delegate { p.highlights.Add(new Highlight()); Again(); };
            more.Field(null, add);
        }

        void Extras(Project p)
        {
            Section s = Add("Download buttons");
            for (int n = 0; n < p.downloads.Count; n++)
            {
                Download d = p.downloads[n];
                s.Text1("Button " + (n + 1) + " text", d.label, v => { d.label = v; Changed(p); }, 0, 2, "Download the app");
                s.Text1("Link, clear both to remove", d.href, v => { d.href = v.Trim(); Changed(p); }, 1, 2, "https://");
            }
            Button add = UI.TextButton("Add download", false);
            add.Click += delegate { p.downloads.Add(new Download()); Again(); };
            s.Field(null, add);

            Section r = Add("Reference");
            r.Text1("Name", p.reference.name, v => { p.reference.name = v; Changed(p); }, 0, 2);
            r.Text1("Job title", p.reference.title, v => { p.reference.title = v; Changed(p); }, 1, 2);
            r.Text1("LinkedIn link", p.reference.linkedin, v => { p.reference.linkedin = v.Trim(); Changed(p); }, hint: "https://www.linkedin.com/in/...");
        }
    }
}
