import { inject, Service } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Service()
export class PingService {
  private http = inject(HttpClient);

  private pingUrl: string = 'https://localhost:44314/api/ping';

  get ping(): Observable<string> {
    return this.http.get<string>(this.pingUrl);
  }
}

export default PingService;
