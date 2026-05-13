import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default function DashboardPage() {
  return (
    <div className="space-y-4">
      <h1 className="font-semibold text-2xl">Dashboard</h1>
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Órdenes hoy</CardTitle>
            <CardDescription>Total del día</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="font-bold text-3xl">—</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Recaudación</CardTitle>
            <CardDescription>Pesos del día</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="font-bold text-3xl">$ —</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Pendientes</CardTitle>
            <CardDescription>Autorizaciones / resultados</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="font-bold text-3xl">—</div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
