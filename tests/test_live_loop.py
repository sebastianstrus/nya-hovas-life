from harness import go
def L(g):
  g.wait_for_timeout(9000);g.evaluate("window.__g.begin('free')");g.wait_for_timeout(12000);print('live ok',g.evaluate("[window.__g.c.x|0,document.getElementById('kmh').textContent]"))
go([],500,340,live=L)
