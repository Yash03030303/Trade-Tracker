// src/pages/PortfolioAnalysisPage.js
import React, { useState, useRef, useCallback } from 'react';
import {
    Card, Button, Spinner, Alert, Container, Row, Col,
    Table, Badge, Form,
} from 'react-bootstrap';
import { getAuth } from 'firebase/auth';

const API_URL = process.env.REACT_APP_AI_API_URL;
const MAX_FILE_SIZE_MB = 8;
const MAX_FILES = 10;

// Concentration thresholds
const OVER_CONCENTRATED_PCT = 30;
const HIGH_CONCENTRATION_PCT = 20;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const toBase64 = (file) =>
    new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result.split(',')[1]);
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });

const formatINR = (val) => {
    if (val === null || val === undefined) return '—';
    return new Intl.NumberFormat('en-IN', {
        style: 'currency', currency: 'INR', maximumFractionDigits: 2,
    }).format(val);
};

const pnlColor = (val) => {
    if (val === null || val === undefined) return 'inherit';
    return val >= 0 ? 'var(--bs-success, #28a745)' : 'var(--bs-danger, #dc3545)';
};

// ---------------------------------------------------------------------------
// Multi-Image Uploader
// ---------------------------------------------------------------------------

const MultiImageUploader = ({ files, onFilesAdded, onRemove }) => {
    const inputRef = useRef(null);
    const [dragging, setDragging] = useState(false);

    const processFiles = useCallback((rawFiles) => {
        const valid = [];
        const errors = [];
        Array.from(rawFiles).forEach((f) => {
            if (!f.type.startsWith('image/')) {
                errors.push(`${f.name}: not an image`);
            } else if (f.size > MAX_FILE_SIZE_MB * 1024 * 1024) {
                errors.push(`${f.name}: exceeds ${MAX_FILE_SIZE_MB} MB`);
            } else if (files.length + valid.length >= MAX_FILES) {
                errors.push(`${f.name}: max ${MAX_FILES} images reached`);
            } else {
                valid.push({ file: f, preview: URL.createObjectURL(f) });
            }
        });
        if (valid.length) onFilesAdded(valid, errors);
        else if (errors.length) onFilesAdded([], errors);
    }, [files, onFilesAdded]);

    const handleDrop = (e) => {
        e.preventDefault();
        setDragging(false);
        processFiles(e.dataTransfer.files);
    };

    const handleChange = (e) => {
        processFiles(e.target.files);
        e.target.value = '';   // allow re-selecting same file
    };

    return (
        <div>
            {/* Drop zone */}
            <div
                onClick={() => inputRef.current?.click()}
                onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                onDragLeave={() => setDragging(false)}
                onDrop={handleDrop}
                style={{
                    border: `2px dashed ${dragging ? 'var(--accent, #6366f1)' : '#6c757d'}`,
                    borderRadius: '12px',
                    padding: files.length ? '20px 24px' : '48px 24px',
                    textAlign: 'center',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                    background: dragging ? 'rgba(99,102,241,0.06)' : 'transparent',
                }}
            >
                <div style={{ fontSize: '2.5rem', marginBottom: '8px' }}>📸</div>
                <p style={{ fontWeight: 600, marginBottom: '4px' }}>
                    {files.length === 0
                        ? 'Drag & drop portfolio screenshots here'
                        : `${files.length} image${files.length > 1 ? 's' : ''} selected — drag more to add`}
                </p>
                <p className="text-muted" style={{ fontSize: '0.82rem', marginBottom: '12px' }}>
                    JPG, PNG, WEBP · max {MAX_FILE_SIZE_MB} MB each · up to {MAX_FILES} screenshots
                </p>
                <Button
                    variant="outline-primary"
                    size="sm"
                    onClick={(e) => { e.stopPropagation(); inputRef.current?.click(); }}
                >
                    {files.length ? '+ Add More' : 'Choose Files'}
                </Button>
                <input
                    ref={inputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    style={{ display: 'none' }}
                    onChange={handleChange}
                />
            </div>

            {/* Thumbnail grid */}
            {files.length > 0 && (
                <Row className="mt-3 g-2">
                    {files.map((item, idx) => (
                        <Col key={idx} xs={6} sm={4} md={3}>
                            <div style={{ position: 'relative' }}>
                                <img
                                    src={item.preview}
                                    alt={`Screenshot ${idx + 1}`}
                                    style={{
                                        width: '100%',
                                        height: '110px',
                                        objectFit: 'cover',
                                        borderRadius: '8px',
                                        border: '2px solid rgba(99,102,241,0.3)',
                                    }}
                                />
                                {/* Remove button */}
                                <button
                                    onClick={() => onRemove(idx)}
                                    style={{
                                        position: 'absolute',
                                        top: '4px',
                                        right: '4px',
                                        background: 'rgba(220,53,69,0.9)',
                                        border: 'none',
                                        borderRadius: '50%',
                                        width: '22px',
                                        height: '22px',
                                        color: 'white',
                                        fontSize: '12px',
                                        cursor: 'pointer',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        fontWeight: 700,
                                    }}
                                >
                                    ✕
                                </button>
                                {/* Label */}
                                <div style={{
                                    position: 'absolute',
                                    bottom: '4px',
                                    left: '4px',
                                    background: 'rgba(0,0,0,0.6)',
                                    color: 'white',
                                    fontSize: '10px',
                                    padding: '2px 6px',
                                    borderRadius: '4px',
                                }}>
                                    #{idx + 1}
                                </div>
                            </div>
                        </Col>
                    ))}
                </Row>
            )}
        </div>
    );
};

// ---------------------------------------------------------------------------
// Sector Diversification Chart
// ---------------------------------------------------------------------------

const SECTOR_COLORS = [
    '#6366f1', '#8b5cf6', '#06b6d4', '#10b981', '#f59e0b',
    '#ef4444', '#3b82f6', '#ec4899', '#14b8a6', '#f97316',
    '#84cc16', '#a855f7', '#0ea5e9', '#d946ef', '#22d3ee',
];

const SectorChart = ({ sectorSummary }) => {
    if (!sectorSummary || Object.keys(sectorSummary).length === 0) return null;

    const sectors = Object.entries(sectorSummary).map(([name, data], idx) => ({
        name,
        ...data,
        color: SECTOR_COLORS[idx % SECTOR_COLORS.length],
    }));

    return (
        <Card className="shadow-sm mb-4">
            <Card.Header style={{ background: 'linear-gradient(135deg, #f59e0b 0%, #ef4444 100%)', color: 'white' }}>
                <h5 className="mb-0">⚖️ Sector Diversification Analysis</h5>
            </Card.Header>
            <Card.Body>
                <Row>
                    {/* Bar chart */}
                    <Col md={7}>
                        <h6 className="text-muted mb-3" style={{ fontSize: '0.82rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                            Allocation by Sector (% of Current Value)
                        </h6>
                        {sectors.map((sec) => {
                            const pct = sec.pct_of_portfolio;
                            const isOver  = pct >= OVER_CONCENTRATED_PCT;
                            const isHigh  = pct >= HIGH_CONCENTRATION_PCT && !isOver;
                            return (
                                <div key={sec.name} className="mb-2">
                                    <div className="d-flex justify-content-between align-items-center mb-1">
                                        <span style={{ fontSize: '0.83rem', fontWeight: 500 }}>
                                            {isOver && <span title="Over-concentrated">⚠️ </span>}
                                            {isHigh && <span title="High concentration">⚡ </span>}
                                            {sec.name}
                                        </span>
                                        <span style={{ fontSize: '0.8rem', color: '#6b7280' }}>
                                            {pct.toFixed(1)}% · {sec.stocks.length} stock{sec.stocks.length > 1 ? 's' : ''}
                                        </span>
                                    </div>
                                    <div style={{
                                        height: '10px',
                                        background: '#e5e7eb',
                                        borderRadius: '999px',
                                        overflow: 'hidden',
                                    }}>
                                        <div style={{
                                            width: `${Math.min(pct, 100)}%`,
                                            height: '100%',
                                            background: isOver ? '#ef4444' : isHigh ? '#f59e0b' : sec.color,
                                            borderRadius: '999px',
                                            transition: 'width 0.5s ease',
                                        }} />
                                    </div>
                                </div>
                            );
                        })}
                    </Col>

                    {/* Sector table */}
                    <Col md={5}>
                        <div style={{ overflowX: 'auto' }}>
                            <Table size="sm" bordered style={{ fontSize: '0.78rem' }}>
                                <thead style={{ background: 'rgba(245,158,11,0.1)' }}>
                                    <tr>
                                        <th>Sector</th>
                                        <th className="text-end">Cur. Value</th>
                                        <th className="text-end">P&amp;L</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {sectors.map((sec) => (
                                        <tr key={sec.name}>
                                            <td>
                                                <span style={{
                                                    display: 'inline-block',
                                                    width: '8px', height: '8px',
                                                    borderRadius: '50%',
                                                    background: sec.color,
                                                    marginRight: '5px',
                                                }} />
                                                {sec.name}
                                            </td>
                                            <td className="text-end">{formatINR(sec.current_value)}</td>
                                            <td className="text-end" style={{ color: pnlColor(sec.pnl), fontWeight: 600 }}>
                                                {formatINR(sec.pnl)}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </Table>
                        </div>

                        {/* Concentration legend */}
                        <div style={{ fontSize: '0.75rem', color: '#6b7280', marginTop: '8px' }}>
                            <span style={{ color: '#ef4444' }}>⚠️</span> Over-concentrated (&gt;{OVER_CONCENTRATED_PCT}%)&nbsp;
                            <span style={{ color: '#f59e0b' }}>⚡</span> High (&gt;{HIGH_CONCENTRATION_PCT}%)
                        </div>
                    </Col>
                </Row>
            </Card.Body>
        </Card>
    );
};

// ---------------------------------------------------------------------------
// Holdings Table
// ---------------------------------------------------------------------------

const HoldingsTable = ({ holdings, imagesProcessed }) => {
    if (!holdings || holdings.length === 0) return null;

    const totalInvested    = holdings.reduce((s, h) => s + (h.invested ?? 0), 0);
    const totalCurrent     = holdings.reduce((s, h) => s + (h.current_value ?? 0), 0);
    const totalPnl         = holdings.reduce((s, h) => s + (h.pnl ?? 0), 0);
    const overallPnlPct    = totalInvested > 0 ? (totalPnl / totalInvested) * 100 : 0;

    return (
        <Card className="shadow-sm mb-4">
            <Card.Header style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', color: 'white' }}>
                <div className="d-flex justify-content-between align-items-center">
                    <h5 className="mb-0">📋 Holdings ({holdings.length} stocks)</h5>
                    {imagesProcessed > 1 && (
                        <Badge bg="light" text="dark" style={{ fontSize: '0.78rem' }}>
                            Consolidated from {imagesProcessed} screenshots
                        </Badge>
                    )}
                </div>
            </Card.Header>
            <div style={{ overflowX: 'auto' }}>
                <Table bordered hover responsive className="mb-0" style={{ fontSize: '0.88rem' }}>
                    <thead style={{ background: 'rgba(99,102,241,0.08)' }}>
                        <tr>
                            <th>#</th>
                            <th>Stock</th>
                            <th className="text-end">Qty</th>
                            <th className="text-end">Avg Price</th>
                            <th className="text-end">Cur. Price</th>
                            <th className="text-end">Invested</th>
                            <th className="text-end">Cur. Value</th>
                            <th className="text-end">P&amp;L</th>
                            <th className="text-end">P&amp;L %</th>
                        </tr>
                    </thead>
                    <tbody>
                        {holdings.map((h, i) => (
                            <tr key={i}>
                                <td>{i + 1}</td>
                                <td><strong>{h.stock ?? '—'}</strong></td>
                                <td className="text-end">{h.qty ?? '—'}</td>
                                <td className="text-end">{formatINR(h.avg_price)}</td>
                                <td className="text-end">{formatINR(h.current_price)}</td>
                                <td className="text-end">{formatINR(h.invested)}</td>
                                <td className="text-end">{formatINR(h.current_value)}</td>
                                <td className="text-end" style={{ color: pnlColor(h.pnl), fontWeight: 600 }}>
                                    {formatINR(h.pnl)}
                                </td>
                                <td className="text-end" style={{ color: pnlColor(h.pnl_pct) }}>
                                    {h.pnl_pct != null
                                        ? `${h.pnl_pct >= 0 ? '+' : ''}${h.pnl_pct.toFixed(2)}%`
                                        : '—'}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                    <tfoot style={{ fontWeight: 700, background: 'rgba(99,102,241,0.06)' }}>
                        <tr>
                            <td colSpan={5} className="text-end"><strong>Totals</strong></td>
                            <td className="text-end">{formatINR(totalInvested)}</td>
                            <td className="text-end">{formatINR(totalCurrent)}</td>
                            <td className="text-end" style={{ color: pnlColor(totalPnl), fontWeight: 700 }}>
                                {formatINR(totalPnl)}
                            </td>
                            <td className="text-end" style={{ color: pnlColor(overallPnlPct) }}>
                                {totalInvested > 0 ? `${overallPnlPct >= 0 ? '+' : ''}${overallPnlPct.toFixed(2)}%` : '—'}
                            </td>
                        </tr>
                    </tfoot>
                </Table>
            </div>
        </Card>
    );
};

// ---------------------------------------------------------------------------
// Analysis Report Renderer
// ---------------------------------------------------------------------------

const AnalysisReport = ({ analysis }) => {
    if (!analysis) return null;

    const lines = analysis.split('\n').map((line, index) => {
        if (line.match(/^\*\*.*\*\*$/)) {
            return <h5 key={index} style={{ marginTop: '1rem', color: 'var(--accent, #6366f1)' }}>{line.replace(/\*\*/g, '')}</h5>;
        }
        if (line.match(/^#+\s/)) {
            return <h5 key={index} style={{ marginTop: '1rem', color: 'var(--accent, #6366f1)' }}>{line.replace(/^#+\s/, '')}</h5>;
        }
        if (line.includes('**')) {
            const parts = line.split(/\*\*(.*?)\*\*/g);
            return (
                <p key={index} style={{ marginBottom: '0.3rem' }}>
                    {parts.map((part, i) => i % 2 === 1 ? <strong key={i}>{part}</strong> : part)}
                </p>
            );
        }
        if (line.trim().startsWith('- ') || line.trim().startsWith('• ')) {
            return <p key={index} style={{ marginBottom: '0.2rem', paddingLeft: '1rem' }}>• {line.replace(/^[\s]*[-•]\s/, '')}</p>;
        }
        if (line.trim() === '') return <br key={index} />;
        return <p key={index} style={{ marginBottom: '0.3rem' }}>{line}</p>;
    });

    return (
        <Card className="shadow-sm">
            <Card.Header style={{
                background: 'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)',
                color: 'white',
            }}>
                <h5 className="mb-0">🤖 AI Portfolio Analysis</h5>
            </Card.Header>
            <Card.Body style={{ fontSize: '0.95rem', lineHeight: '1.7' }}>
                {lines}
            </Card.Body>
            <Card.Footer className="text-muted text-end" style={{ fontSize: '0.8rem' }}>
                Generated on {new Date().toLocaleString('en-IN')}
            </Card.Footer>
        </Card>
    );
};

// ---------------------------------------------------------------------------
// Main Page
// ---------------------------------------------------------------------------

const PHASE_LABELS = {
    uploading: '📷 Reading portfolio screenshots...',
    analysis:  '🤖 Classifying sectors & generating analysis...',
};

const PortfolioAnalysisPage = () => {
    const [files, setFiles]             = useState([]);   // [{ file, preview }]
    const [fileErrors, setFileErrors]   = useState([]);
    const [customQuery, setCustomQuery] = useState('Give me a comprehensive analysis of my portfolio.');
    const [phase, setPhase]             = useState('');
    const [holdings, setHoldings]       = useState([]);
    const [analysis, setAnalysis]       = useState('');
    const [status, setStatus]           = useState('');
    const [sectorSummary, setSectorSummary] = useState({});
    const [imagesProcessed, setImagesProcessed] = useState(0);
    const [error, setError]             = useState('');

    const handleFilesAdded = (newItems, errors) => {
        setFileErrors(errors);
        setFiles(prev => [...prev, ...newItems]);
        // Clear previous results when new files added
        setHoldings([]);
        setAnalysis('');
        setStatus('');
        setSectorSummary({});
        setError('');
    };

    const handleRemove = (idx) => {
        setFiles(prev => {
            const updated = prev.filter((_, i) => i !== idx);
            return updated;
        });
    };

    const handleClearAll = () => {
        setFiles([]);
        setFileErrors([]);
        setHoldings([]);
        setAnalysis('');
        setStatus('');
        setSectorSummary({});
        setError('');
    };

    const handleAnalyze = async () => {
        if (files.length === 0) {
            setError('Please upload at least one portfolio screenshot.');
            return;
        }

        setError('');
        setHoldings([]);
        setAnalysis('');
        setStatus('');
        setImagesProcessed(0);

        const auth = getAuth();
        const user = auth.currentUser;
        if (!user) {
            setError('You must be logged in to use this feature.');
            return;
        }

        try {
            setPhase('uploading');

            // Encode all images to base64 in parallel
            const encoded = await Promise.all(
                files.map(async (item) => ({
                    image_base64:  await toBase64(item.file),
                    image_mime_type: item.file.type,
                }))
            );

            setPhase('analysis');

            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 300_000); // 5 min

            let response;
            try {
                response = await fetch(`${API_URL}/portfolio-analysis`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        user_id: user.uid,
                        images: encoded,
                        custom_query: customQuery,
                    }),
                    signal: controller.signal,
                });
            } catch (fetchErr) {
                if (fetchErr.name === 'AbortError') {
                    throw new Error('Request timed out after 5 minutes. The AI server may be busy — please try again.');
                }
                throw new Error(`Cannot reach the AI server at ${API_URL}. Make sure the backend is running.`);
            } finally {
                clearTimeout(timeoutId);
                setPhase('');
            }

            if (!response.ok) {
                const errData = await response.json().catch(() => ({}));
                throw new Error(errData.detail || `Server error: ${response.status}`);
            }

            const data = await response.json();
            setStatus(data.status);
            setImagesProcessed(data.images_processed ?? files.length);
            if (data.sector_summary && Object.keys(data.sector_summary).length) {
                setSectorSummary(data.sector_summary);
            }

            if (data.status === 'extraction_failed') {
                setError('The AI could not read any of your screenshots. Please ensure the images are clear and show portfolio holdings.');
                return;
            }

            if (data.holdings?.length) setHoldings(data.holdings);
            if (data.analysis) setAnalysis(data.analysis);

        } catch (err) {
            console.error('Portfolio analysis error:', err);
            setError(err.message || 'Something went wrong. Please try again.');
            setPhase('');
        }
    };

    const isLoading   = phase !== '';
    const totalInvested = holdings.reduce((s, h) => s + (h.invested ?? 0), 0);
    const totalCurrent  = holdings.reduce((s, h) => s + (h.current_value ?? 0), 0);
    const totalPnl      = holdings.reduce((s, h) => s + (h.pnl ?? 0), 0);

    return (
        <Container>
            <h4 className="page-title">📸 Portfolio Screenshot Analysis</h4>

            {/* Upload Card */}
            <Row className="mb-4">
                <Col md={12}>
                    <Card className="shadow-sm">
                        <Card.Header style={{
                            background: 'var(--accent-grad, linear-gradient(135deg,#6366f1,#8b5cf6))',
                            color: 'white',
                        }}>
                            <h5 className="mb-0">📤 Upload Portfolio Screenshots</h5>
                        </Card.Header>
                        <Card.Body>
                            <MultiImageUploader
                                files={files}
                                onFilesAdded={handleFilesAdded}
                                onRemove={handleRemove}
                            />

                            {/* File errors */}
                            {fileErrors.length > 0 && (
                                <Alert variant="warning" className="mt-2 mb-0 py-2" style={{ fontSize: '0.85rem' }}>
                                    {fileErrors.map((e, i) => <div key={i}>⚠️ {e}</div>)}
                                </Alert>
                            )}

                            {files.length > 0 && (
                                <div className="mt-3">
                                    <Form.Group className="mb-3">
                                        <Form.Label><strong>Custom Question (optional)</strong></Form.Label>
                                        <Form.Control
                                            as="textarea"
                                            rows={2}
                                            value={customQuery}
                                            onChange={(e) => setCustomQuery(e.target.value)}
                                            placeholder="e.g. Which stocks should I exit? Am I over-exposed to IT sector?"
                                        />
                                    </Form.Group>

                                    <div className="d-flex gap-2">
                                        <Button
                                            disabled={isLoading}
                                            onClick={handleAnalyze}
                                            style={{
                                                background: 'var(--accent-grad, linear-gradient(135deg,#6366f1,#8b5cf6))',
                                                border: 'none',
                                                fontWeight: 600,
                                                padding: '10px 30px',
                                            }}
                                        >
                                            {isLoading ? (
                                                <>
                                                    <Spinner animation="border" size="sm" className="me-2" />
                                                    {PHASE_LABELS[phase]}
                                                </>
                                            ) : (
                                                `🔍 Analyze ${files.length > 1 ? `${files.length} Screenshots` : 'Portfolio'}`
                                            )}
                                        </Button>

                                        <Button
                                            variant="outline-secondary"
                                            disabled={isLoading}
                                            onClick={handleClearAll}
                                        >
                                            🗑 Clear All
                                        </Button>
                                    </div>
                                </div>
                            )}
                        </Card.Body>
                    </Card>
                </Col>
            </Row>

            {/* Error */}
            {error && (
                <Alert variant="danger" dismissible onClose={() => setError('')}>
                    <Alert.Heading>Analysis Failed</Alert.Heading>
                    <p className="mb-0">{error}</p>
                </Alert>
            )}

            {/* Loading */}
            {isLoading && (
                <Card className="shadow-sm mb-4">
                    <Card.Body className="text-center py-5">
                        <Spinner animation="border" variant="primary" style={{ width: '3rem', height: '3rem' }} />
                        <p className="mt-3 text-muted">
                            {PHASE_LABELS[phase]}
                            {files.length > 1 && phase === 'uploading' && (
                                <><br /><small>Processing {files.length} images one by one...</small></>
                            )}
                            <br />
                            <small>Large vision models may take 1–3 minutes per image.</small>
                        </p>
                    </Card.Body>
                </Card>
            )}

            {/* No Holdings */}
            {status === 'no_holdings' && !isLoading && (
                <Card className="shadow-sm mb-4">
                    <Card.Body className="text-center py-5">
                        <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📭</div>
                        <h5 style={{ color: 'var(--accent, #6366f1)', fontWeight: 700 }}>No Holdings Detected</h5>
                        <p className="text-muted mb-0">
                            No stock holdings found in any of the uploaded screenshots.
                            <br />Try uploading clearer images of your holdings/portfolio page.
                        </p>
                    </Card.Body>
                </Card>
            )}

            {/* Results */}
            {!isLoading && holdings.length > 0 && (
                <>
                    {/* Quick stat badges */}
                    <Row className="mb-3 g-2">
                        {[
                            { label: 'Stocks',       value: holdings.length,         bg: 'primary' },
                            { label: 'Invested',     value: formatINR(totalInvested), bg: 'secondary' },
                            { label: 'Current Value',value: formatINR(totalCurrent),  bg: 'info' },
                            {
                                label: 'Net P&L',
                                value: formatINR(totalPnl),
                                bg: totalPnl >= 0 ? 'success' : 'danger',
                            },
                        ].map(({ label, value, bg }) => (
                            <Col key={label} xs={6} md={3}>
                                <Card className="text-center shadow-sm py-2">
                                    <div className="text-muted" style={{ fontSize: '0.75rem' }}>{label}</div>
                                    <Badge bg={bg} style={{ fontSize: '0.95rem', padding: '6px 10px' }}>
                                        {value}
                                    </Badge>
                                </Card>
                            </Col>
                        ))}
                    </Row>

                    <HoldingsTable holdings={holdings} imagesProcessed={imagesProcessed} />
                </>
            )}

            {!isLoading && Object.keys(sectorSummary).length > 0 && (
                <SectorChart sectorSummary={sectorSummary} />
            )}

            {!isLoading && analysis && <AnalysisReport analysis={analysis} />}
        </Container>
    );
};

export default PortfolioAnalysisPage;
