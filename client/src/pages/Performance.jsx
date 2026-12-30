import React, { useEffect, useState } from "react";
import { Award, TrendingUp } from "lucide-react";
import api from "../api";
export default function Performance() {
  const [rows, setRows] = useState([]);
  useEffect(() => {
    api
      .get("/reports/performance")
      .then((r) => setRows(r.data.performance))
      .catch(() => {});
  }, []);
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">TEAM ANALYTICS</p>
          <h1>Performance</h1>
          <p className="muted">
            Task completion and workload indicators by employee.
          </p>
        </div>
      </div>
      <div className="panel table-panel">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>EMPLOYEE</th>
                <th>DEPARTMENT</th>
                <th>TOTAL TASKS</th>
                <th>COMPLETED</th>
                <th>OVERDUE</th>
                <th>WORK LOGS</th>
                <th>COMPLETION RATE</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.user._id}>
                  <td>
                    <div className="person-cell">
                      <div className="avatar">
                        {r.user.profilePic ? (
                          <img
                            src={r.user.profilePic}
                            alt={`${r.user.name}'s profile`}
                          />
                        ) : (
                          r.user.name[0]
                        )}
                      </div>
                      <b>{r.user.name}</b>
                    </div>
                  </td>
                  <td>{r.user.department}</td>
                  <td>{r.total}</td>
                  <td>
                    <span className="metric-good">{r.completed}</span>
                  </td>
                  <td>
                    <span className="metric-bad">{r.overdue}</span>
                  </td>
                  <td>{r.logs}</td>
                  <td>
                    <div className="progress-cell">
                      <div className="bar">
                        <i style={{ width: `${r.completionRate}%` }} />
                      </div>
                      <b>{r.completionRate}%</b>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {rows.length === 0 && (
          <div className="empty">
            Performance data will appear when employees have assigned tasks.
          </div>
        )}
      </div>
    </>
  );
}
