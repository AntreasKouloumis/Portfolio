// The look shared by the OpusGrade desktop apps: themes, fonts, buttons, fields and dialogs.
// Taken from LaunchWick (src/LaunchWick.cs), so both apps look the same.

using System;
using System.Drawing;
using System.Drawing.Text;
using System.Linq;
using System.Runtime.InteropServices;
using System.Windows.Forms;

namespace PortfolioAdmin
{
    static class Native
    {
        [DllImport("user32.dll")] public static extern bool ReleaseCapture();
        [DllImport("user32.dll")] public static extern IntPtr SendMessage(IntPtr hWnd, int msg, int wParam, int lParam);
        [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
        [DllImport("dwmapi.dll")] public static extern int DwmSetWindowAttribute(IntPtr hWnd, int attribute, ref int value, int size);

        public static void RoundCorners(IntPtr handle)
        {
            try { int corner = 2; DwmSetWindowAttribute(handle, 33, ref corner, 4); } catch { }
        }

        public static void Drag(Form form)
        {
            try { ReleaseCapture(); SendMessage(form.Handle, 0xA1, 2, 0); } catch { }
        }

        public static void DpiAware()
        {
            try { SetProcessDPIAware(); } catch { }
        }
    }

    static class Look
    {
        // Base, raised, line, text, muted text, accent, warning, changes
        public static readonly string[][] Themes =
        {
            new[] { "Default", "#0B0E14", "#141924", "#2C3340", "#E8E8F0", "#9AA1AD", "#53D2C7", "#FF8A80", "#E8B04B" },
            new[] { "Darcula (JetBrains)", "#2B2B2B", "#3C3F41", "#515658", "#A9B7C6", "#808080", "#CC7832", "#FF6B68", "#FFC66D" },
            new[] { "Dark Modern (VS Code)", "#181818", "#1F1F1F", "#3C3C3C", "#CCCCCC", "#9D9D9D", "#0078D4", "#F85149", "#CCA700" },
            new[] { "Dracula", "#282A36", "#44475A", "#6272A4", "#F8F8F2", "#A4ABCB", "#BD93F9", "#FF5555", "#FFB86C" },
            new[] { "Nord", "#2E3440", "#3B4252", "#4C566A", "#ECEFF4", "#A5ADBB", "#88C0D0", "#BF616A", "#EBCB8B" },
            new[] { "Catppuccin Mocha", "#1E1E2E", "#313244", "#45475A", "#CDD6F4", "#A6ADC8", "#94E2D5", "#F38BA8", "#F9E2AF" },
            new[] { "Solarized Light", "#FDF6E3", "#EEE8D5", "#93A1A1", "#586E75", "#839496", "#268BD2", "#DC322F", "#B58900" },
        };

        public static Color Paper, Paper2, Line, Ink, Muted, Accent, Danger, Amber;
        public static readonly Color CloseHover = Color.FromArgb(196, 43, 28);
        public static Font Body, Bold, Small, Icon, IconSmall, IconMark, Dot;
        public static float Scale = 1f;

        public static void Load(string theme)
        {
            string[] t = Themes.FirstOrDefault(x => x[0] == theme) ?? Themes[0];
            Color[] c = t.Skip(1).Select(h => ColorTranslator.FromHtml(h)).ToArray();
            Paper = c[0]; Paper2 = c[1]; Line = c[2]; Ink = c[3]; Muted = c[4]; Accent = c[5]; Danger = c[6]; Amber = c[7];

            using (Graphics g = Graphics.FromHwnd(IntPtr.Zero)) Scale = g.DpiX / 96f;

            // Windows 11 icon font, with the Windows 10 one as fallback
            string iconFamily = "Segoe MDL2 Assets", textFamily = "Segoe UI", boldFamily = "Segoe UI Semibold";
            using (InstalledFontCollection fonts = new InstalledFontCollection())
            {
                if (fonts.Families.Any(f => f.Name == "Segoe Fluent Icons")) iconFamily = "Segoe Fluent Icons";
                // Windows 11 text face, the one its own dialogs and Settings use, with Segoe UI as fallback
                if (fonts.Families.Any(f => f.Name == "Segoe UI Variable Text"))
                {
                    textFamily = "Segoe UI Variable Text";
                    boldFamily = "Segoe UI Variable Text Semibold";
                    if (!fonts.Families.Any(f => f.Name == boldFamily)) boldFamily = "Segoe UI Variable Text";
                }
            }

            Body = new Font(textFamily, 9.5f);
            Bold = new Font(boldFamily, 9.5f);
            Small = new Font(boldFamily, 8.5f);
            Icon = new Font(iconFamily, 9f);
            IconSmall = new Font(iconFamily, 7f);
            IconMark = new Font(iconFamily, 11f);
            Dot = new Font(textFamily, 8f);
        }

        public static int S(int px) { return (int)Math.Round(px * Scale); }

        // One height for text boxes, dropdowns and text buttons, the same as Windows 11's
        public static int InputHeight { get { return S(32); } }
        public static Padding P(int l, int t, int r, int b) { return new Padding(S(l), S(t), S(r), S(b)); }
    }

    static class Glyph
    {
        public const string Close = "\uE8BB", Minimize = "\uE921", Reload = "\uE72C", Up = "\uE70E", Down = "\uE70D", Remove = "\uE711", Add = "\uE710", Play = "\uE768", Picture = "\uE8B9", Video = "\uE714";
    }

    static class UI
    {
        public static ToolTip Tips;

        public static Button IconButton(string glyph, string tip)
        {
            Button b = new Button();
            b.Text = glyph;
            b.Font = Look.Icon;
            b.ForeColor = Look.Muted;
            b.BackColor = Look.Paper;
            b.FlatStyle = FlatStyle.Flat;
            b.FlatAppearance.BorderSize = 1;
            b.FlatAppearance.BorderColor = Look.Paper;
            b.FlatAppearance.MouseOverBackColor = Look.Line;
            b.Size = new Size(Look.S(30), Look.S(26));
            b.Margin = Look.P(1, 0, 1, 0);
            b.Padding = Padding.Empty;
            b.Cursor = Cursors.Hand;
            b.TabStop = false;
            b.UseCompatibleTextRendering = false;
            if (tip != null) Tips.SetToolTip(b, tip);
            return b;
        }

        public static Button TextButton(string text, bool primary)
        {
            SoftButton b = new SoftButton { Primary = primary };
            b.Text = text;
            b.Font = Look.Body;
            b.ForeColor = primary ? Draw.On(Look.Accent) : Look.Ink;
            b.FlatStyle = FlatStyle.Flat;
            b.FlatAppearance.BorderColor = Look.Line;
            b.AutoSize = true;
            b.AutoSizeMode = AutoSizeMode.GrowAndShrink;
            // As tall as the text boxes and dropdowns next to it
            b.MinimumSize = new Size(Look.S(84), Look.InputHeight);
            b.MaximumSize = new Size(0, Look.InputHeight);
            b.Padding = Look.P(12, 0, 12, 0);
            b.Margin = Look.P(8, 0, 0, 0);
            b.Cursor = Cursors.Hand;
            return b;
        }

        public static Label Text(string text, Font font, Color color)
        {
            Label l = new Label();
            l.Text = text;
            l.Font = font;
            l.ForeColor = color;
            l.AutoSize = true;
            return l;
        }

        public static FlowLayoutPanel Strip(FlowDirection direction)
        {
            FlowLayoutPanel f = new FlowLayoutPanel();
            f.FlowDirection = direction;
            f.WrapContents = false;
            f.AutoSize = true;
            f.AutoSizeMode = AutoSizeMode.GrowAndShrink;
            f.Margin = Padding.Empty;
            f.Padding = Padding.Empty;
            return f;
        }

        public static Picker Pick(int width)
        {
            return new Picker { Width = Look.S(width) };
        }

        public static void Say(IWin32Window owner, string text)
        {
            using (MessageDialog d = new MessageDialog(text, null, false)) d.ShowDialog(owner);
        }

        // Asks before something happens; the button says what it does
        public static bool Ask(IWin32Window owner, string text, string yes, bool danger, string no = "Cancel")
        {
            using (MessageDialog d = new MessageDialog(text, yes, danger, no)) return d.ShowDialog(owner) == DialogResult.OK;
        }
    }

    // ---------- modern controls ----------
    // The dialogs' controls, painted like Windows 11's own in the theme colours. WinForms draws its own ones square.

    static class Draw
    {
        public static Color Mix(Color a, Color b, float t)
        {
            return Color.FromArgb((int)(a.R + (b.R - a.R) * t), (int)(a.G + (b.G - a.G) * t), (int)(a.B + (b.B - a.B) * t));
        }

        // Black or white, whichever reads on this colour
        public static Color On(Color c) { return c.R * 0.299 + c.G * 0.587 + c.B * 0.114 > 140 ? Color.FromArgb(16, 18, 22) : Color.White; }

        public static bool DarkTheme { get { return Look.Paper.GetBrightness() < 0.5f; } }

        // Fields stand out from what they lie on: raised on the window, sunken in a card
        public static Color FieldOn(Control parent) { return parent != null && parent.BackColor == Look.Paper2 ? Look.Paper : Look.Paper2; }

        public static System.Drawing.Drawing2D.GraphicsPath Round(RectangleF r, float radius)
        {
            float d = Math.Max(1f, Math.Min(radius * 2, Math.Min(r.Width, r.Height)));
            System.Drawing.Drawing2D.GraphicsPath p = new System.Drawing.Drawing2D.GraphicsPath();
            p.AddArc(r.X, r.Y, d, d, 180, 90);
            p.AddArc(r.Right - d, r.Y, d, d, 270, 90);
            p.AddArc(r.Right - d, r.Bottom - d, d, d, 0, 90);
            p.AddArc(r.X, r.Bottom - d, d, d, 90, 90);
            p.CloseFigure();
            return p;
        }

        public static void Box(Graphics g, Rectangle r, int radius, Color fill, Color line)
        {
            g.SmoothingMode = System.Drawing.Drawing2D.SmoothingMode.AntiAlias;
            using (System.Drawing.Drawing2D.GraphicsPath p = Round(new RectangleF(r.X + 0.5f, r.Y + 0.5f, r.Width - 1, r.Height - 1), Look.S(radius)))
            {
                using (SolidBrush b = new SolidBrush(fill)) g.FillPath(b, p);
                using (Pen pen = new Pen(line)) g.DrawPath(pen, p);
            }
        }

        public static void Label(Graphics g, string text, Font font, Rectangle r, Color color, TextFormatFlags extra)
        {
            TextRenderer.DrawText(g, text, font, r, color, TextFormatFlags.VerticalCenter | TextFormatFlags.SingleLine | TextFormatFlags.NoPrefix | extra);
        }

        [DllImport("uxtheme.dll", CharSet = CharSet.Unicode)] static extern int SetWindowTheme(IntPtr hWnd, string app, string ids);
        [DllImport("dwmapi.dll")] static extern int DwmSetWindowAttribute(IntPtr hWnd, int attribute, ref int value, int size);
        [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern IntPtr SendMessage(IntPtr hWnd, int msg, IntPtr wParam, string lParam);

        // Slim scroll bars in the theme's shade
        public static void Scrollbars(Control c)
        {
            c.HandleCreated += delegate { ScrollbarsOf(c.Handle); };
            if (c.IsHandleCreated) ScrollbarsOf(c.Handle);
        }

        public static void ScrollbarsOf(IntPtr handle)
        {
            try { SetWindowTheme(handle, DarkTheme ? "DarkMode_Explorer" : "Explorer", null); } catch { }
        }

        static void Attribute(IntPtr handle, int attribute, int value)
        {
            try { DwmSetWindowAttribute(handle, attribute, ref value, 4); } catch { }
        }

        static int Ref(Color c) { return c.R | c.G << 8 | c.B << 16; }

        // Round corners and a border in the theme colour, on Windows 11; a dropdown's list gets smaller corners
        public static void Frame(IntPtr handle, bool window)
        {
            Attribute(handle, 33, window ? 2 : 3);
            Attribute(handle, 34, Ref(Look.Line));
        }

        public static void Placeholder(TextBox box, string text)
        {
            box.HandleCreated += delegate { SendMessage(box.Handle, 0x1501, (IntPtr)1, text); };
        }
    }

    class SoftButton : Button
    {
        bool hover, down;
        public bool Primary;

        public SoftButton() { SetStyle(ControlStyles.UserPaint | ControlStyles.AllPaintingInWmPaint | ControlStyles.OptimizedDoubleBuffer, true); }
        protected override void OnMouseEnter(EventArgs e) { hover = true; Invalidate(); base.OnMouseEnter(e); }
        protected override void OnMouseLeave(EventArgs e) { hover = false; Invalidate(); base.OnMouseLeave(e); }
        protected override void OnMouseDown(MouseEventArgs e) { down = true; Invalidate(); base.OnMouseDown(e); }
        protected override void OnMouseUp(MouseEventArgs e) { down = false; Invalidate(); base.OnMouseUp(e); }

        protected override void OnPaint(PaintEventArgs e)
        {
            Color under = Parent != null ? Parent.BackColor : Look.Paper;
            e.Graphics.Clear(under);
            Color fill = Primary ? Look.Accent : Draw.Mix(under, Look.Ink, 0.08f);
            if (!Enabled) fill = Draw.Mix(under, Look.Ink, 0.04f);
            else if (down) fill = Draw.Mix(fill, under, 0.25f);
            else if (hover) fill = Draw.Mix(fill, Look.Ink, Primary ? 0.18f : 0.07f);
            Color line = !Enabled ? fill : Primary ? fill : FlatAppearance.BorderColor;
            Draw.Box(e.Graphics, ClientRectangle, 5, fill, line);
            if (Focused && ShowFocusCues) Draw.Box(e.Graphics, Rectangle.Inflate(ClientRectangle, -2, -2), 4, fill, Primary ? Draw.On(fill) : Look.Ink);
            Draw.Label(e.Graphics, Text, Font, ClientRectangle, Enabled ? ForeColor : Draw.Mix(under, Look.Ink, 0.4f), TextFormatFlags.HorizontalCenter);
        }
    }

    // A check box, or with Switch the on and off slider of Windows Settings
    class Tick : CheckBox
    {
        bool hover;
        public bool Switch;

        public Tick()
        {
            SetStyle(ControlStyles.UserPaint | ControlStyles.AllPaintingInWmPaint | ControlStyles.OptimizedDoubleBuffer, true);
            AutoSize = true;
            Font = Look.Body;
            ForeColor = Look.Ink;
            Cursor = Cursors.Hand;
        }

        int MarkWidth { get { return Look.S(Switch ? 40 : 18); } }
        int MarkHeight { get { return Look.S(Switch ? 20 : 18); } }

        public override Size GetPreferredSize(Size proposed)
        {
            Size t = string.IsNullOrEmpty(Text) ? Size.Empty : TextRenderer.MeasureText(Text, Font);
            return new Size(MarkWidth + 2 + (t.Width > 0 ? t.Width + Look.S(8) : 0), Math.Max(MarkHeight + 2, t.Height + Look.S(4)));
        }

        protected override void OnMouseEnter(EventArgs e) { hover = true; Invalidate(); base.OnMouseEnter(e); }
        protected override void OnMouseLeave(EventArgs e) { hover = false; Invalidate(); base.OnMouseLeave(e); }

        protected override void OnPaint(PaintEventArgs e)
        {
            Color under = Parent != null ? Parent.BackColor : Look.Paper;
            e.Graphics.Clear(under);
            Rectangle r = new Rectangle(1, (Height - MarkHeight) / 2, MarkWidth, MarkHeight);
            Mark(e.Graphics, r, Checked, Switch, hover, under);
            if (Focused && ShowFocusCues) using (Pen p = new Pen(Look.Ink)) e.Graphics.DrawRectangle(p, 0, 0, Width - 1, Height - 1);
            Draw.Label(e.Graphics, Text, Font, new Rectangle(r.Right + Look.S(8), 0, Width - r.Right - Look.S(8), Height), ForeColor, TextFormatFlags.NoPadding);
        }

        public static void Mark(Graphics g, Rectangle r, bool on, bool slider, bool hover, Color under)
        {
            Color fill = on ? Look.Accent : Draw.Mix(under, Look.Ink, hover ? 0.12f : 0.05f);
            Color line = on ? Look.Accent : Draw.Mix(under, Look.Ink, 0.5f);
            Draw.Box(g, r, slider ? 10 : 4, fill, line);
            if (slider)
            {
                int d = Look.S(hover ? 14 : 12), inset = (r.Height - d) / 2;
                using (SolidBrush b = new SolidBrush(on ? Draw.On(Look.Accent) : Draw.Mix(under, Look.Ink, 0.7f)))
                    g.FillEllipse(b, on ? r.Right - d - inset : r.X + inset, r.Y + inset, d, d);
            }
            else if (on) Draw.Label(g, "\uE73E", Look.Icon, r, Draw.On(Look.Accent), TextFormatFlags.HorizontalCenter | TextFormatFlags.NoPadding);
        }
    }

    // A dropdown with a rounded face and a rounded list
    class Picker : ComboBox
    {
        bool hover;

        public Picker()
        {
            SetStyle(ControlStyles.UserPaint | ControlStyles.AllPaintingInWmPaint | ControlStyles.OptimizedDoubleBuffer, true);
            DropDownStyle = ComboBoxStyle.DropDownList;
            DrawMode = DrawMode.OwnerDrawFixed;
            Font = Look.Body;
            ItemHeight = Look.S(26);
            MaxDropDownItems = 12;
            ForeColor = Look.Ink;
            BackColor = Look.Paper2;
        }

        protected override void OnMouseEnter(EventArgs e) { hover = true; Invalidate(); base.OnMouseEnter(e); }
        protected override void OnMouseLeave(EventArgs e) { hover = false; Invalidate(); base.OnMouseLeave(e); }
        // While the list is open, Windows reports the row under the pointer as the selected one; the choice is what it was before
        bool open;
        int chosen = -1;
        int Current { get { return open ? chosen : SelectedIndex; } }

        protected override void OnDropDown(EventArgs e) { chosen = SelectedIndex; open = true; base.OnDropDown(e); }
        protected override void OnDropDownClosed(EventArgs e) { open = false; Invalidate(); base.OnDropDownClosed(e); }
        protected override void OnSelectedIndexChanged(EventArgs e) { Invalidate(); base.OnSelectedIndexChanged(e); }
        protected override void OnGotFocus(EventArgs e) { Invalidate(); base.OnGotFocus(e); }
        protected override void OnLostFocus(EventArgs e) { Invalidate(); base.OnLostFocus(e); }

        // The wheel scrolls the page; it used to change whatever dropdown was under the pointer
        protected override void OnMouseWheel(MouseEventArgs e)
        {
            if (DroppedDown) { base.OnMouseWheel(e); return; }
            HandledMouseEventArgs h = e as HandledMouseEventArgs;
            if (h != null) h.Handled = true;
            for (Control c = Parent; c != null; c = c.Parent)
            {
                ScrollableControl s = c as ScrollableControl;
                if (s == null || !s.AutoScroll) continue;
                s.AutoScrollPosition = new Point(0, -s.AutoScrollPosition.Y - e.Delta / 2);
                return;
            }
        }

        protected override void OnPaint(PaintEventArgs e)
        {
            Color under = Parent != null ? Parent.BackColor : Look.Paper;
            e.Graphics.Clear(under);
            Color fill = Draw.Mix(Draw.FieldOn(Parent), Look.Ink, hover ? 0.06f : 0f);
            Draw.Box(e.Graphics, ClientRectangle, 5, fill, Focused && ShowFocusCues ? Look.Accent : Look.Line);
            int at = Current;
            string text = at >= 0 && at < Items.Count ? GetItemText(Items[at]) : "";
            Draw.Label(e.Graphics, text, Font, new Rectangle(Look.S(8), 0, Width - Look.S(32), Height), Look.Ink, TextFormatFlags.EndEllipsis);
            Draw.Label(e.Graphics, "\uE70D", Look.IconSmall, new Rectangle(Width - Look.S(26), 0, Look.S(20), Height), Look.Muted, TextFormatFlags.HorizontalCenter);
        }

        protected override void OnDrawItem(DrawItemEventArgs e)
        {
            if (e.Index < 0) return;
            SoftList.Row(e, GetItemText(Items[e.Index]), Font, Look.Paper2, e.Index == Current);
        }

        protected override void WndProc(ref Message m)
        {
            // The list is a window of its own, which says hello each time it is painted
            if (m.Msg == 0x134 && m.LParam != list) { list = m.LParam; Draw.Frame(list, false); Draw.ScrollbarsOf(list); }
            base.WndProc(ref m);
        }
        IntPtr list;
    }

    // A list with rounded highlights
    class SoftList : ListBox
    {
        public SoftList()
        {
            DrawMode = DrawMode.OwnerDrawFixed;
            BorderStyle = BorderStyle.None;
            IntegralHeight = false;
            Font = Look.Body;
            ForeColor = Look.Ink;
            ItemHeight = Look.S(28);
            Draw.Scrollbars(this);
        }

        public static void Row(DrawItemEventArgs e, string text, Font font, Color back, bool current)
        {
            Rectangle r = Under(e, back, (e.State & DrawItemState.Selected) != 0, current);
            Draw.Label(e.Graphics, text, font, new Rectangle(r.X + Look.S(10), r.Y, r.Width - Look.S(14), r.Height), Look.Ink, TextFormatFlags.EndEllipsis);
        }

        // The highlight behind a row, with the accent pill on the current one
        public static Rectangle Under(DrawItemEventArgs e, Color back, bool lit, bool current)
        {
            using (SolidBrush b = new SolidBrush(back)) e.Graphics.FillRectangle(b, e.Bounds);
            Rectangle r = Rectangle.Inflate(e.Bounds, -Look.S(3), -Look.S(1));
            Color fill = Draw.Mix(back, Look.Ink, 0.10f);
            if (lit) Draw.Box(e.Graphics, r, 4, fill, fill);
            if (current) Draw.Box(e.Graphics, new Rectangle(r.X, r.Y + r.Height / 4, Look.S(3), r.Height - r.Height / 4 * 2), 2, Look.Accent, Look.Accent);
            return r;
        }

        protected override void OnDrawItem(DrawItemEventArgs e)
        {
            if (e.Index < 0 || e.Index >= Items.Count) return;
            bool on = (e.State & DrawItemState.Selected) != 0;
            Row(e, GetItemText(Items[e.Index]), Font, BackColor, on);
        }
    }

    // The rounded frame around a text box or list, with an accent line under it while you type
    class Frame : Panel
    {
        readonly Control inner;
        readonly bool line;
        bool focus;

        // One line: the text box sits centred. Otherwise the content fills the frame.
        public Frame(Control inner, int width, int height, bool line)
        {
            this.inner = inner;
            this.line = line;
            SetStyle(ControlStyles.UserPaint | ControlStyles.AllPaintingInWmPaint | ControlStyles.OptimizedDoubleBuffer | ControlStyles.ResizeRedraw, true);
            Margin = Padding.Empty;
            TextBox t = inner as TextBox;
            if (t != null) { t.BorderStyle = BorderStyle.None; t.Font = Look.Body; t.ForeColor = Look.Ink; }
            Size = new Size(width, height);
            Controls.Add(inner);
            inner.Enter += delegate { focus = true; Invalidate(); };
            inner.Leave += delegate { focus = false; Invalidate(); };
            Cursor = line ? Cursors.IBeam : Cursors.Default;
            Arrange();
        }

        // Follows content that grows, such as the commit message
        public void Grow()
        {
            inner.SizeChanged += delegate { Height = inner.Height + Look.S(10); };
            Height = inner.Height + Look.S(10);
        }

        protected virtual int Reserved { get { return 0; } }

        protected override void OnMouseDown(MouseEventArgs e) { inner.Focus(); base.OnMouseDown(e); }
        protected override void OnResize(EventArgs e) { base.OnResize(e); Arrange(); }
        protected override void OnParentChanged(EventArgs e)
        {
            base.OnParentChanged(e);
            inner.BackColor = Draw.FieldOn(Parent);
        }

        void Arrange()
        {
            if (inner == null) return;
            if (inner is TextBox && !((TextBox)inner).Multiline)
                inner.SetBounds(Look.S(9), (Height - inner.PreferredSize.Height) / 2, Width - Look.S(16) - Reserved, inner.PreferredSize.Height);
            else if (inner is TextBox) inner.SetBounds(Look.S(9), Look.S(6), Width - Look.S(16), Height - Look.S(10));
            else if (line) inner.SetBounds(Look.S(7), Look.S(5), Width - Look.S(14), inner.Height);
            else inner.SetBounds(Look.S(3), Look.S(5), Width - Look.S(6), Height - Look.S(10));
        }

        protected override void OnPaint(PaintEventArgs e)
        {
            e.Graphics.Clear(Parent != null ? Parent.BackColor : Look.Paper);
            Draw.Box(e.Graphics, ClientRectangle, 5, Draw.FieldOn(Parent), Look.Line);
            if (!line) return;
            using (SolidBrush b = new SolidBrush(focus ? Look.Accent : Draw.Mix(Look.Line, Look.Ink, 0.25f)))
                e.Graphics.FillRectangle(b, Look.S(3), Height - (focus ? Look.S(2) : 1), Width - Look.S(6), focus ? Look.S(2) : 1);
        }
    }

    // What Windows' message box says, in the look of the other dialogs
    class MessageDialog : Dialog
    {
        public MessageDialog(string text, string yes, bool danger, string no = "Cancel") : base(Program.Name)
        {
            Label l = UI.Text(text, Look.Body, Look.Ink);
            l.MaximumSize = new Size(Look.S(380), 0);
            l.MinimumSize = new Size(Look.S(260), 0);
            Body.Controls.Add(l);
            Button ok = UI.TextButton(yes ?? "OK", !danger);
            if (danger) { ok.ForeColor = Look.Danger; ok.FlatAppearance.BorderColor = Look.Danger; }
            ok.DialogResult = DialogResult.OK;
            if (yes == null) { Body.Controls.Add(Buttons(ok)); AcceptButton = ok; CancelButton = ok; return; }
            Button cancel = UI.TextButton(no, false);
            cancel.DialogResult = DialogResult.Cancel;
            Body.Controls.Add(Buttons(ok, cancel));
            CancelButton = cancel;
            // Enter must not confirm something that cannot be taken back
            if (danger) ActiveControl = cancel; else AcceptButton = ok;
        }
    }

    class Dialog : Form
    {
        public FlowLayoutPanel Body;
        readonly Label heading;
        readonly Button shut;

        public Dialog(string title)
        {
            Text = title;
            FormBorderStyle = FormBorderStyle.None;
            StartPosition = FormStartPosition.CenterScreen;
            TopMost = true;
            ShowInTaskbar = false;
            BackColor = Look.Paper;
            ForeColor = Look.Ink;
            Font = Look.Body;
            AutoSize = true;
            AutoSizeMode = AutoSizeMode.GrowAndShrink;
            // A dialog gets its own tooltips. Sharing the panel's ties them to this window,
            // and every tooltip on the panel stopped working once the dialog closed.
            ToolTip outer = UI.Tips;
            UI.Tips = new ToolTip { ShowAlways = true, InitialDelay = 300, ReshowDelay = 100 };
            FormClosed += (s, e) => { ToolTip mine = UI.Tips; UI.Tips = outer; if (mine != outer) mine.Dispose(); };
            Body = UI.Strip(FlowDirection.TopDown);
            Body.Location = new Point(Look.S(24), Look.S(56));
            Controls.Add(Body);

            // Its own title bar, in line with the content: Windows puts the title 6 pixels from the edge
            heading = UI.Text(title, Look.Bold, Look.Ink);
            heading.UseMnemonic = false;
            heading.Location = new Point(Look.S(21), Look.S(20));
            shut = UI.IconButton(Glyph.Close, "Close");
            shut.FlatAppearance.MouseOverBackColor = Color.FromArgb(196, 43, 28);
            shut.Size = new Size(Look.S(32), Look.S(32));
            shut.Click += (s, e) => { DialogResult = DialogResult.Cancel; Close(); };
            Controls.Add(heading);
            Controls.Add(shut);
            MouseEventHandler drag = (s, e) => { if (e.Button == MouseButtons.Left) Native.Drag(this); };
            MouseDown += drag;
            heading.MouseDown += drag;
            Emblem mark = new Emblem(true, 24);
            mark.Location = new Point(Look.S(24), heading.Top + (heading.PreferredHeight - mark.Height) / 2);
            mark.MouseDown += drag;
            Controls.Add(mark);
            heading.Left = mark.Right + Look.S(5);
        }

        // As large as the content and the title need, with the same space on every side
        public override Size GetPreferredSize(Size proposed)
        {
            if (shut == null) return base.GetPreferredSize(proposed); // still being built
            Size b = Body.GetPreferredSize(Size.Empty);
            int width = Math.Max(b.Width, heading.Left + heading.PreferredWidth + Look.S(24));
            return new Size(width + Look.S(48), Body.Top + b.Height + Look.S(24));
        }

        protected override void OnLayout(LayoutEventArgs e)
        {
            base.OnLayout(e);
            if (shut != null) shut.Location = new Point(ClientSize.Width - shut.Width - Look.S(12), Look.S(12));
        }

        // Windows 11 rounds the window and adds its shadow; Windows 10 keeps square corners
        protected override void OnHandleCreated(EventArgs e)
        {
            base.OnHandleCreated(e);
            Draw.Frame(Handle, true);
        }

        protected Label Heading(string text, bool first)
        {
            Label h = UI.Text(text, Look.Small, Look.Muted);
            h.Margin = Look.P(0, first ? 0 : 16, 0, 6);
            return h;
        }

        protected FlowLayoutPanel Buttons(params Button[] buttons)
        {
            FlowLayoutPanel row = UI.Strip(FlowDirection.LeftToRight);
            row.Margin = Look.P(0, 20, 0, 0);
            row.Anchor = AnchorStyles.Right;
            row.Controls.AddRange(buttons);
            return row;
        }
    }
}
