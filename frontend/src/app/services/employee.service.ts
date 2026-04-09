import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Apollo } from 'apollo-angular';
import { map } from 'rxjs/operators';
import { Observable } from 'rxjs';
import {
  GET_ALL_EMPLOYEES,
  ADD_EMPLOYEE,
  UPDATE_EMPLOYEE,
  DELETE_EMPLOYEE,
} from '../graphql.operations';
import { environment } from '../../environments/environment';

export interface Employee {
  _id: string;
  first_name: string;
  last_name: string;
  email: string;
  gender: string;
  designation: string;
  salary: number;
  date_of_joining: string;
  department: string;
  employee_photo?: string;
}

export interface EmployeeInput {
  first_name: string;
  last_name: string;
  email: string;
  gender: string;
  designation: string;
  salary: number;
  date_of_joining: string;
  department: string;
  employee_photo?: string;
}

@Injectable({ providedIn: 'root' })
export class EmployeeService {
  constructor(private apollo: Apollo, private http: HttpClient) {}

  getAllEmployees(): Observable<Employee[]> {
    return this.apollo
      .watchQuery<{ getAllEmployees: Employee[] }>({
        query: GET_ALL_EMPLOYEES,
        fetchPolicy: 'network-only',
      })
      .valueChanges.pipe(
        map((result) => (result.data?.getAllEmployees ?? []) as Employee[])
      );
  }

  // Uses HttpClient directly to bypass Apollo watchQuery variable issue
  getEmployeeById(eid: string): Observable<Employee> {
    const query = `
      query SearchEmployeeByEid($eid: ID!) {
        searchEmployeeByEid(eid: $eid) {
          _id first_name last_name email gender
          designation salary date_of_joining department employee_photo
        }
      }
    `;
    return this.http
      .post<{ data: { searchEmployeeByEid: Employee } }>(
        environment.graphqlUri,
        { query, variables: { eid } }
      )
      .pipe(map((res) => res.data.searchEmployeeByEid));
  }

  // Uses HttpClient directly for search
  searchByDesignationOrDepartment(
    designation?: string,
    department?: string
  ): Observable<Employee[]> {
    const query = `
      query SearchEmployees($designation: String, $department: String) {
        searchEmployeeByDesignationOrDepartment(designation: $designation, department: $department) {
          _id first_name last_name email gender
          designation salary date_of_joining department employee_photo
        }
      }
    `;
    return this.http
      .post<{ data: { searchEmployeeByDesignationOrDepartment: Employee[] } }>(
        environment.graphqlUri,
        { query, variables: { designation: designation ?? null, department: department ?? null } }
      )
      .pipe(map((res) => res.data.searchEmployeeByDesignationOrDepartment ?? []));
  }

  addEmployee(input: EmployeeInput): Observable<Employee> {
    return this.apollo
      .mutate<{ addNewEmployee: Employee }>({
        mutation: ADD_EMPLOYEE,
        variables: { input },
      })
      .pipe(map((result) => result.data!.addNewEmployee));
  }

  updateEmployee(eid: string, input: Partial<EmployeeInput>): Observable<Employee> {
    return this.apollo
      .mutate<{ updateEmployeeByEid: Employee }>({
        mutation: UPDATE_EMPLOYEE,
        variables: { eid, input },
      })
      .pipe(map((result) => result.data!.updateEmployeeByEid));
  }

  deleteEmployee(eid: string): Observable<{ message: string }> {
    return this.apollo
      .mutate<{ deleteEmployeeByEid: { message: string } }>({
        mutation: DELETE_EMPLOYEE,
        variables: { eid },
        refetchQueries: [{ query: GET_ALL_EMPLOYEES }],
      })
      .pipe(map((result) => result.data!.deleteEmployeeByEid));
  }
}
