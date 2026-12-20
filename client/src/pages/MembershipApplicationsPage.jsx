import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import api from "../services/api";

export default function MembershipApplicationsPage() {
  const { clubId } = useParams();
  const { user } = useAuth();
  const [status, setStatus] = useState("pending");
  const [applications, setApplications] = useState([]);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState("");
  const isMainAdmin = user?.isMainAdmin === true;
  const baseUrl = isMainAdmin
    ? "/admin/membership-applications"
    : `/clubs/${clubId}/membership-applications`;

  useEffect(() => {
    let active = true;
    api.get(baseUrl, { params: { status } })
      .then(({ data }) => {
        if (!active) return;
        setApplications(data.data);
        setError("");
      })
      .catch((loadError) => {
        if (active) {
          setError(loadError.response?.data?.message || "Unable to load membership applications");
        }
      });

    return () => {
      active = false;
    };
  }, [baseUrl, status]);

  const review = async (application, decision) => {
    setBusyId(application._id);
    setError("");
    try {
      await api.patch(`${baseUrl}/${application._id}`, { status: decision });
      setApplications((current) => current.filter((entry) => entry._id !== application._id));
    } catch (reviewError) {
      setError(reviewError.response?.data?.message || "Unable to review membership application");
    } finally {
      setBusyId("");
    }
  };

  return (
    <main className="page">
      <header>
        <div>
          <strong>Membership applications</strong>
          <span>{isMainAdmin ? "Main admin review" : "Club admin review"}</span>
        </div>
        <Link className="link-button" to={isMainAdmin ? "/clubs" : `/clubs/${clubId}`}>
          Back
        </Link>
      </header>
      <section className="card">
        <p>One approval activates the applicant's membership immediately.</p>
        <label>
          Application status
          <select value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        {applications.length === 0 ? (
          <p>No {status} applications.</p>
        ) : (
          <ul>
            {applications.map((application) => (
              <li key={application._id}>
                <div>
                  <strong>{application.userId?.name || "Applicant"}</strong>
                  <span>{application.userId?.email}</span>
                  {application.clubId?.name && <span>{application.clubId.name}</span>}
                  {application.message && <span>{application.message}</span>}
                </div>
                {application.status === "pending" && (
                  <div className="actions">
                    <button
                      disabled={busyId === application._id}
                      onClick={() => review(application, "approved")}
                    >
                      Approve &amp; register
                    </button>
                    <button
                      className="secondary"
                      disabled={busyId === application._id}
                      onClick={() => review(application, "rejected")}
                    >
                      Reject
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
