import {BehaviorSubject} from 'rxjs';
import {Injectable} from '@angular/core';

@Injectable()
export class PaginationService {
  tablePageSize: BehaviorSubject<TablePageSize> =
    new BehaviorSubject<TablePageSize>({skip: 0, limit: 10, pageSize: 10});

  calculatePageSize: BehaviorSubject<PageSizeCal> =
    new BehaviorSubject<PageSizeCal>({
      totalData: 0,
      pageSize: 0,
      tableData: [],
      serialNumberArray: [],
    });
  changePagesize: BehaviorSubject<PageSize> = new BehaviorSubject<PageSize>({
    pageSize: 10,
  });
}

export interface PageSelection {
  skip: number;
  limit: number;
}

export interface TablePageSize {
  skip: number;
  limit: number;
  pageSize: number;
}

export interface PageSizeCal {
  totalData: number;
  pageSize: number;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  tableData: Array<any>;
  serialNumberArray: Array<number>;
}

export interface PageSize {
  pageSize: number;
}
